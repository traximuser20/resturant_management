import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import api from '../lib/api';
import { useToast } from '../lib/toast';

const STATUSES = ['PENDING', 'CONFIRMED', 'SEATED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'];

export default function ReservationsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [form, setForm] = useState({
    customerName: '',
    partySize: '2',
    startTime: '',
    endTime: '',
  });
  const [wait, setWait] = useState({ customerName: '', partySize: '2' });

  const { data: list } = useQuery({
    queryKey: ['reservations'],
    queryFn: async () => (await api.get('/reservations')).data,
  });
  const { data: availability } = useQuery({
    queryKey: ['availability', date],
    queryFn: async () => (await api.get(`/reservations/availability?date=${date}`)).data,
  });
  const { data: waitlist } = useQuery({
    queryKey: ['waitlist'],
    queryFn: async () => (await api.get('/reservations/waitlist')).data,
  });

  const create = useMutation({
    mutationFn: async () => api.post('/reservations', { ...form, partySize: +form.partySize }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reservations'] });
      qc.invalidateQueries({ queryKey: ['availability'] });
      setForm({ customerName: '', partySize: '2', startTime: '', endTime: '' });
      toast.success('Reservation booked');
    },
    onError: () => toast.error('Booking failed', 'That table may already be booked'),
  });
  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) =>
      api.patch(`/reservations/${id}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reservations'] }),
  });
  const addWait = useMutation({
    mutationFn: async () => api.post('/reservations/waitlist', { ...wait, partySize: +wait.partySize }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['waitlist'] });
      setWait({ customerName: '', partySize: '2' });
    },
    onError: () => toast.error('Could not add to waitlist'),
  });
  const updateWait = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) =>
      api.patch(`/reservations/waitlist/${id}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['waitlist'] }),
  });

  const pickSlot = (time: string) => {
    const start = time.slice(0, 16);
    const end = new Date(new Date(time).getTime() + 60 * 60 * 1000).toISOString().slice(0, 16);
    setForm((f) => ({ ...f, startTime: start, endTime: end }));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold animate-fade-in bg-gradient-to-r from-indigo-600 to-indigo-400 bg-clip-text text-transparent">
          Reservations
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          Book tables, check availability and manage the waitlist
        </p>
      </div>

      <div className="card">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
          <h2 className="font-semibold flex items-center gap-2">📆 Availability</h2>
          <input
            type="date"
            className="input w-auto"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {(availability?.slots || []).map((s: any) => (
            <button
              key={s.time}
              onClick={() => pickSlot(s.time)}
              disabled={s.available === 0}
              className={`shrink-0 rounded-xl border px-3 py-2 text-xs text-left transition-colors ${
                s.available === 0
                  ? 'border-slate-200 dark:border-slate-700 text-slate-400 cursor-not-allowed'
                  : 'border-indigo-200 dark:border-indigo-700 hover:bg-indigo-50 dark:hover:bg-indigo-900/30'
              }`}
              title={`${s.available} tables free`}
            >
              <span className="block font-semibold">
                {new Date(s.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
              <span className="block text-[10px] opacity-70">{s.available} free</span>
            </button>
          ))}
          {(!availability?.slots || availability.slots.length === 0) && (
            <p className="text-sm text-slate-400 py-2">No availability data.</p>
          )}
        </div>
      </div>

      <div className="card-elevated grid grid-cols-1 md:grid-cols-5 gap-2 items-center">
        <input
          className="input"
          placeholder="Guest name"
          value={form.customerName}
          onChange={(e) => setForm({ ...form, customerName: e.target.value })}
        />
        <input
          className="input"
          type="number"
          placeholder="Party"
          value={form.partySize}
          onChange={(e) => setForm({ ...form, partySize: e.target.value })}
        />
        <input
          className="input"
          type="datetime-local"
          value={form.startTime}
          onChange={(e) => setForm({ ...form, startTime: e.target.value })}
        />
        <input
          className="input"
          type="datetime-local"
          value={form.endTime}
          onChange={(e) => setForm({ ...form, endTime: e.target.value })}
        />
        <button
          onClick={() => create.mutate()}
          disabled={!form.customerName || !form.startTime || !form.endTime}
          className="btn-primary disabled:opacity-50"
        >
          Book
        </button>
      </div>

      <div className="space-y-3 stagger">
        {(list || []).map((r: any) => (
          <div
            key={r.id}
            className="card flex justify-between items-center gap-3 hover:scale-[1.01] transition-transform"
          >
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 shrink-0 rounded-2xl bg-indigo-100 dark:bg-indigo-900/40 flex items-center justify-center text-xl">
                📅
              </div>
              <div className="min-w-0">
                <p className="font-semibold truncate">{r.customerName}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {r.partySize} guests · {new Date(r.startTime).toLocaleString()}
                </p>
              </div>
            </div>
            <select
              className="input w-auto text-xs"
              value={r.status}
              aria-label={`Status for reservation ${r.customerName}`}
              onChange={(e) => setStatus.mutate({ id: r.id, status: e.target.value })}
            >
              {STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        ))}
        {(!list || list.length === 0) && (
          <div className="card text-center text-slate-400 py-10">No reservations yet.</div>
        )}
      </div>

      <div className="card">
        <h2 className="font-semibold mb-3 flex items-center gap-2">⏳ Waitlist</h2>
        <div className="flex gap-2 flex-wrap mb-3">
          <input
            className="input"
            placeholder="Guest name"
            value={wait.customerName}
            onChange={(e) => setWait({ ...wait, customerName: e.target.value })}
          />
          <input
            className="input w-20"
            type="number"
            value={wait.partySize}
            onChange={(e) => setWait({ ...wait, partySize: e.target.value })}
          />
          <button
            className="btn-secondary"
            disabled={!wait.customerName}
            onClick={() => addWait.mutate()}
          >
            + Add
          </button>
        </div>
        <ul className="divide-y dark:divide-slate-700">
          {(waitlist || []).map((w: any) => (
            <li key={w.id} className="py-2 flex items-center justify-between gap-2">
              <div>
                <p className="font-medium text-sm">
                  {w.customerName} · {w.partySize}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {w.quotedWait ? `~${w.quotedWait} min · ` : ''}
                  {w.status}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  className="btn-secondary !py-1 !px-3 text-xs"
                  onClick={() => updateWait.mutate({ id: w.id, status: 'SEATED' })}
                >
                  Seat
                </button>
                <button
                  className="btn-secondary !py-1 !px-3 text-xs"
                  onClick={() => updateWait.mutate({ id: w.id, status: 'CANCELLED' })}
                >
                  Cancel
                </button>
              </div>
            </li>
          ))}
          {(!waitlist || waitlist.length === 0) && (
            <li className="py-4 text-center text-slate-400">No one waiting.</li>
          )}
        </ul>
      </div>
    </div>
  );
}
