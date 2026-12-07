import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import api from '../lib/api';
import { useToast } from '../lib/toast';

const STATUSES = ['FREE', 'OCCUPIED', 'RESERVED', 'CLEANING'];

const STATUS_STYLE: Record<string, string> = {
  FREE: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700',
  OCCUPIED: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 border-red-300 dark:border-red-700',
  RESERVED: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 border-amber-300 dark:border-amber-700',
  CLEANING: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600',
};

interface DragState {
  id: string;
  startX: number;
  startY: number;
  origX: number;
  origY: number;
  moved: boolean;
}

export default function TablesPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [numberInput, setNumberInput] = useState('');
  const [seats, setSeats] = useState('4');
  const [selected, setSelected] = useState<string[]>([]);
  const [qr, setQr] = useState<{ tableId: string; url: string; dataUrl: string } | null>(null);

  const { data: tables } = useQuery({
    queryKey: ['tables'],
    queryFn: async () => (await api.get('/tables')).data,
  });
  const { data: merges } = useQuery({
    queryKey: ['table-merges'],
    queryFn: async () => (await api.get('/tables/merges')).data,
  });

  const create = useMutation({
    mutationFn: async () => api.post('/tables', { number: +numberInput, seats: +seats }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tables'] });
      setNumberInput('');
      toast.success('Table added');
    },
    onError: () => toast.error('Could not add table', 'Table numbers must be unique'),
  });
  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) =>
      api.patch(`/tables/${id}/status`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tables'] }),
  });
  const move = useMutation({
    mutationFn: async ({ id, posX, posY }: { id: string; posX: number; posY: number }) =>
      api.patch(`/tables/${id}`, { posX, posY }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tables'] }),
  });
  const merge = useMutation({
    mutationFn: async () => api.post('/tables/merge', { tableAId: selected[0], tableBId: selected[1] }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['table-merges'] });
      setSelected([]);
      toast.success('Tables merged');
    },
    onError: () => toast.error('Merge failed', 'Tables may already be merged'),
  });
  const split = useMutation({
    mutationFn: async (mergeId: string) => api.post(`/tables/merges/${mergeId}/split`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['table-merges'] });
      toast.success('Tables split');
    },
    onError: () => toast.error('Split failed'),
  });
  const generateQr = useMutation({
    mutationFn: async (id: string) => (await api.post(`/tables/${id}/qr`)).data,
    onSuccess: (data) => setQr(data),
    onError: () => toast.error('Could not generate QR code'),
  });

  const posOf = (t: any) => positions[t.id] || { x: t.posX || 0, y: t.posY || 0 };

  const onPointerDown = (e: React.PointerEvent, t: any) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const p = posOf(t);
    dragRef.current = {
      id: t.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: p.x,
      origY: p.y,
      moved: false,
    };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
    const maxX = (canvasRef.current?.clientWidth || 900) - 130;
    const maxY = (canvasRef.current?.clientHeight || 560) - 150;
    setPositions((prev) => ({
      ...prev,
      [d.id]: {
        x: Math.min(Math.max(0, d.origX + dx), Math.max(0, maxX)),
        y: Math.min(Math.max(0, d.origY + dy), Math.max(0, maxY)),
      },
    }));
  };
  const onPointerUp = () => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || !d.moved) return;
    const p = positions[d.id];
    if (p) move.mutate({ id: d.id, posX: Math.round(p.x), posY: Math.round(p.y) });
  };

  const toggleSelected = (id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const printQr = () => {
    if (!qr) return;
    const table = (tables || []).find((t: any) => t.id === qr.tableId);
    const win = window.open('', '_blank', 'width=480,height=640');
    if (!win) return;
    win.document.write(
      `<html><head><title>Table ${table?.number ?? ''} QR</title></head>` +
        `<body style="font-family:sans-serif;text-align:center;padding:32px">` +
        `<h2>Table ${table?.number ?? ''}</h2>` +
        `<img src="${qr.dataUrl}" width="320" height="320" alt="Table QR code" />` +
        `<p style="font-size:12px;color:#555;word-break:break-all">${qr.url}</p>` +
        `</body></html>`,
    );
    win.document.close();
    win.focus();
    win.print();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold animate-fade-in bg-gradient-to-r from-indigo-600 to-indigo-400 bg-clip-text text-transparent">
          Tables & Floor Plan
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          Drag tables to arrange the floor · select two to merge · print QR codes for ordering
        </p>
      </div>

      <div className="card-elevated flex gap-2 flex-wrap items-center">
        <input
          className="input"
          placeholder="Table #"
          value={numberInput}
          onChange={(e) => setNumberInput(e.target.value)}
        />
        <input
          className="input w-20"
          placeholder="Seats"
          value={seats}
          onChange={(e) => setSeats(e.target.value)}
        />
        <button
          onClick={() => create.mutate()}
          disabled={!numberInput}
          className="btn-primary disabled:opacity-50"
        >
          + Add Table
        </button>
        <button
          onClick={() => merge.mutate()}
          disabled={selected.length !== 2}
          className="btn-secondary disabled:opacity-50"
        >
          Merge selected ({selected.length}/2)
        </button>
      </div>

      <div
        ref={canvasRef}
        className="relative w-full h-[560px] overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-[radial-gradient(circle_at_1px_1px,rgba(100,116,139,0.25)_1px,transparent_0)] [background-size:24px_24px]"
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      >
        {(tables || []).map((t: any) => {
          const p = posOf(t);
          const isSelected = selected.includes(t.id);
          return (
            <div
              key={t.id}
              style={{ left: p.x, top: p.y }}
              className={`absolute w-[120px] select-none rounded-2xl border-2 p-2 text-center shadow-sm touch-none cursor-grab active:cursor-grabbing transition-shadow ${
                STATUS_STYLE[t.status] || STATUS_STYLE.FREE
              } ${isSelected ? 'ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-slate-900' : ''}`}
              onPointerDown={(e) => onPointerDown(e, t)}
              role="group"
              aria-label={`Table ${t.number}, ${t.seats} seats, ${t.status}`}
            >
              <div className="flex items-center justify-between">
                <input
                  type="checkbox"
                  aria-label={`Select table ${t.number} for merging`}
                  checked={isSelected}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={() => toggleSelected(t.id)}
                  className="accent-indigo-600"
                />
                <span className="text-[10px] uppercase tracking-wide opacity-70">{t.section || 'main'}</span>
              </div>
              <p className="text-xl font-bold leading-tight">#{t.number}</p>
              <p className="text-[11px] opacity-80">{t.seats} seats</p>
              <select
                className="input !py-0.5 !px-1 text-[10px] mt-1 w-full"
                value={t.status}
                aria-label={`Status of table ${t.number}`}
                onPointerDown={(e) => e.stopPropagation()}
                onChange={(e) => setStatus.mutate({ id: t.id, status: e.target.value })}
              >
                {STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <button
                className="mt-1 text-[10px] underline opacity-80 hover:opacity-100"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => generateQr.mutate(t.id)}
              >
                QR
              </button>
            </div>
          );
        })}
      </div>

      <div className="card-elevated">
        <h2 className="font-semibold mb-2">Active merges</h2>
        {(merges || []).length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No merged tables.</p>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-slate-700">
            {(merges || []).map((m: any) => (
              <li key={m.id} className="flex items-center justify-between py-2">
                <span className="text-sm">
                  Table {m.tableA?.number} + Table {m.tableB?.number}
                </span>
                <button className="btn-secondary !py-1 !px-3 text-xs" onClick={() => split.mutate(m.id)}>
                  Split
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {qr && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Table QR code"
          onClick={() => setQr(null)}
        >
          <div className="card-elevated max-w-sm w-full text-center" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold mb-2">
              Table {(tables || []).find((t: any) => t.id === qr.tableId)?.number} QR
            </h2>
            <img src={qr.dataUrl} alt="Table QR code" className="mx-auto w-56 h-56" />
            <p className="text-xs text-slate-500 dark:text-slate-400 break-all mt-2">{qr.url}</p>
            <div className="flex gap-2 justify-center mt-4">
              <button className="btn-primary" onClick={printQr}>
                Print
              </button>
              <button className="btn-secondary" onClick={() => setQr(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
