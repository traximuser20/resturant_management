import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import api from '../lib/api';

export default function TablesPage() {
  const qc = useQueryClient();
  const { data: tables } = useQuery({ queryKey: ['tables'], queryFn: async () => (await api.get('/tables')).data });
  const [number, setNumber] = useState('');
  const [seats, setSeats] = useState('4');

  const create = useMutation({
    mutationFn: async () => api.post('/tables', { number: +number, seats: +seats }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tables'] }); setNumber(''); },
  });

  const setStatus = useMutation({
    mutationFn: async ({ id, status }: any) => api.patch(`/tables/${id}/status`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tables'] }),
  });

  const statusColor: any = { FREE: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200', OCCUPIED: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200', RESERVED: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-200', CLEANING: 'bg-slate-200 text-gray-700 dark:bg-slate-700 dark:text-gray-200' };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold animate-fade-in">Tables & Floor Plan</h1>
      <div className="flex gap-2">
        <input className="border p-2 rounded dark:bg-slate-700 dark:text-white dark:border-slate-600" placeholder="Table #" value={number} onChange={(e) => setNumber(e.target.value)} />
        <input className="border p-2 rounded dark:bg-slate-700 dark:text-white dark:border-slate-600 w-20" placeholder="Seats" value={seats} onChange={(e) => setSeats(e.target.value)} />
        <button onClick={() => create.mutate()} className="bg-indigo-600 text-white px-4 rounded">Add</button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {(tables || []).map((t: any) => (
          <div key={t.id} className={`p-4 rounded shadow ${statusColor[t.status]}`}>
            <p className="font-bold text-lg">Table {t.number}</p>
            <p className="text-sm">{t.seats} seats · {t.section || 'main'}</p>
            <select className="mt-2 border rounded p-1 dark:bg-slate-700 dark:text-white text-sm" value={t.status} onChange={(e) => setStatus.mutate({ id: t.id, status: e.target.value })}>
              {['FREE', 'OCCUPIED', 'RESERVED', 'CLEANING'].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        ))}
      </div>
    </div>
  );
}
