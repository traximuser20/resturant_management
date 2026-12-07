import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import api from '../lib/api';

export default function ReservationsPage() {
  const qc = useQueryClient();
  const { data: list } = useQuery({
    queryKey: ['reservations'],
    queryFn: async () => (await api.get('/reservations')).data,
  });
  const [form, setForm] = useState({
    customerName: '',
    partySize: '2',
    startTime: '',
    endTime: '',
  });

  const create = useMutation({
    mutationFn: async () => api.post('/reservations', { ...form, partySize: +form.partySize }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reservations'] }),
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold animate-fade-in bg-gradient-to-r from-indigo-600 to-indigo-400 bg-clip-text text-transparent">
          Reservations
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Book tables and manage waitlist</p>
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
        <button onClick={() => create.mutate()} className="btn-primary">
          Book
        </button>
      </div>
      <div className="space-y-3 stagger">
        {(list || []).map((r: any) => (
          <div
            key={r.id}
            className="card flex justify-between items-center hover:scale-[1.01] transition-transform"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-900/40 flex items-center justify-center text-xl">
                📅
              </div>
              <div>
                <p className="font-semibold">{r.customerName}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {r.partySize} guests · {new Date(r.startTime).toLocaleString()}
                </p>
              </div>
            </div>
            <span
              className={`text-xs px-2.5 py-1 rounded-full font-medium ${r.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'}`}
            >
              {r.status}
            </span>
          </div>
        ))}
        {(!list || list.length === 0) && (
          <div className="card text-center text-slate-400 py-10">No reservations yet.</div>
        )}
      </div>
    </div>
  );
}
