import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import api from '../lib/api';
import { socket } from '../lib/socket';

export default function KDSPage() {
  const qc = useQueryClient();
  const { data: tickets } = useQuery({
    queryKey: ['kds-tickets'],
    queryFn: async () => (await api.get('/kds/tickets')).data,
  });

  useEffect(() => {
    socket.on('order:created', () => qc.invalidateQueries({ queryKey: ['kds-tickets'] }));
    return () => {
      socket.off('order:created');
    };
  }, [qc]);

  const bump = useMutation({
    mutationFn: async (id: string) => api.patch(`/kds/tickets/${id}/status`, { status: 'DONE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['kds-tickets'] }),
  });
  const start = useMutation({
    mutationFn: async (id: string) =>
      api.patch(`/kds/tickets/${id}/status`, { status: 'IN_PROGRESS' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['kds-tickets'] }),
  });

  const colColor: any = {
    NEW: 'border-amber-400',
    IN_PROGRESS: 'border-indigo-500',
    DONE: 'border-emerald-500',
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold animate-fade-in bg-gradient-to-r from-indigo-600 to-indigo-400 bg-clip-text text-transparent">
          Kitchen Display System
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Live tickets per station</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 stagger">
        {(tickets || []).map((t: any) => (
          <div
            key={t.id}
            className={`card border-l-4 ${colColor[t.status] || 'border-slate-300'} hover:shadow-lg transition`}
          >
            <div className="flex justify-between items-center mb-2">
              <p className="font-bold">Ticket {t.id.slice(0, 6).toUpperCase()}</p>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700">
                {t.status}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
              {t.station?.name || 'Station'} · {t.items?.length || 0} items
            </p>
            <ul className="text-sm space-y-1 mb-3">
              {(t.items || []).map((it: any) => (
                <li key={it.id} className="flex justify-between">
                  <span>{it.orderItem?.menuItem?.name}</span>
                  <span className="text-slate-400">×{it.quantity}</span>
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              {t.status === 'NEW' && (
                <button
                  onClick={() => start.mutate(t.id)}
                  className="btn-primary text-xs px-3 py-1.5"
                >
                  Start
                </button>
              )}
              {t.status !== 'DONE' && (
                <button
                  onClick={() => bump.mutate(t.id)}
                  className="bg-emerald-600 text-white text-xs px-3 py-1.5 rounded-xl font-medium shadow hover:bg-emerald-700 transition"
                >
                  Bump ✓
                </button>
              )}
            </div>
          </div>
        ))}
        {(!tickets || tickets.length === 0) && (
          <div className="card text-center text-slate-400 py-10 col-span-3">
            No tickets. Orders will appear here.
          </div>
        )}
      </div>
    </div>
  );
}
