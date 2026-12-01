import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import api from '../lib/api';

export default function ReservationsPage() {
  const qc = useQueryClient();
  const { data: list } = useQuery({ queryKey: ['reservations'], queryFn: async () => (await api.get('/reservations')).data });
  const [form, setForm] = useState({ customerName: '', partySize: '2', startTime: '', endTime: '' });

  const create = useMutation({
    mutationFn: async () => api.post('/reservations', { ...form, partySize: +form.partySize }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['reservations'] }); },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold animate-fade-in">Reservations</h1>
      <div className="bg-white dark:bg-slate-800 p-4 rounded shadow grid grid-cols-2 md:grid-cols-5 gap-2">
        <input className="border p-2 rounded dark:bg-slate-700 dark:text-white dark:border-slate-600" placeholder="Name" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} />
        <input className="border p-2 rounded dark:bg-slate-700 dark:text-white dark:border-slate-600" type="number" placeholder="Party" value={form.partySize} onChange={(e) => setForm({ ...form, partySize: e.target.value })} />
        <input className="border p-2 rounded dark:bg-slate-700 dark:text-white dark:border-slate-600" type="datetime-local" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
        <input className="border p-2 rounded dark:bg-slate-700 dark:text-white dark:border-slate-600" type="datetime-local" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
        <button onClick={() => create.mutate()} className="bg-indigo-600 text-white rounded">Book</button>
      </div>
      <div className="space-y-2">
        {(list || []).map((r: any) => (
          <div key={r.id} className="bg-white dark:bg-slate-800 p-3 rounded shadow flex justify-between">
            <div>
              <p className="font-semibold">{r.customerName} ({r.partySize})</p>
              <p className="text-sm text-gray-500 dark:text-slate-400">{new Date(r.startTime).toLocaleString()} → {new Date(r.endTime).toLocaleString()}</p>
            </div>
            <span className="text-sm text-indigo-600">{r.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
