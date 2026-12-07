import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import api from '../lib/api';

export default function TablesPage() {
  const qc = useQueryClient();
  const { data: tables } = useQuery({
    queryKey: ['tables'],
    queryFn: async () => (await api.get('/tables')).data,
  });
  const [number, setNumber] = useState('');
  const [seats, setSeats] = useState('4');

  const create = useMutation({
    mutationFn: async () => api.post('/tables', { number: +number, seats: +seats }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tables'] });
      setNumber('');
    },
  });
  const setStatus = useMutation({
    mutationFn: async ({ id, status }: any) => api.patch(`/tables/${id}/status`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tables'] }),
  });

  const statusStyle: any = {
    FREE: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    OCCUPIED: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
    RESERVED: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    CLEANING: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold animate-fade-in bg-gradient-to-r from-indigo-600 to-indigo-400 bg-clip-text text-transparent">
          Tables & Floor Plan
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Manage table status and layout</p>
      </div>
      <div className="card-elevated flex gap-2 flex-wrap items-center">
        <input
          className="input"
          placeholder="Table #"
          value={number}
          onChange={(e) => setNumber(e.target.value)}
        />
        <input
          className="input w-20"
          placeholder="Seats"
          value={seats}
          onChange={(e) => setSeats(e.target.value)}
        />
        <button onClick={() => create.mutate()} className="btn-primary">
          + Add Table
        </button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 stagger">
        {(tables || []).map((t: any) => (
          <div key={t.id} className="card hover:scale-105 transition-transform text-center">
            <div
              className={`w-12 h-12 mx-auto rounded-2xl ${statusStyle[t.status]} flex items-center justify-center text-xl mb-2`}
            >
              🪑
            </div>
            <p className="font-bold text-lg">Table {t.number}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.seats} seats · {t.section || 'main'}
            </p>
            <select
              className="input text-xs mt-2 w-full"
              value={t.status}
              onChange={(e) => setStatus.mutate({ id: t.id, status: e.target.value })}
            >
              {['FREE', 'OCCUPIED', 'RESERVED', 'CLEANING'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </div>
  );
}
