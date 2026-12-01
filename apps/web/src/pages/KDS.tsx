import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import api from '../lib/api';
import { socket } from '../lib/socket';

export default function KDSPage() {
  const qc = useQueryClient();
  useEffect(() => {
    socket.on('order:created', () => qc.invalidateQueries({ queryKey: ['kds-tickets'] }));
    return () => { socket.off('order:created'); };
  }, [qc]);
  const { data: tickets } = useQuery({ queryKey: ['kds-tickets'], queryFn: async () => (await api.get('/kds/tickets')).data });

  const bump = useMutation({
    mutationFn: async (id: string) => api.patch(`/kds/tickets/${id}/status`, { status: 'DONE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['kds-tickets'] }),
  });

  const start = useMutation({
    mutationFn: async (id: string) => api.patch(`/kds/tickets/${id}/status`, { status: 'IN_PROGRESS' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['kds-tickets'] }),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold animate-fade-in">Kitchen Display System</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(tickets || []).map((t: any) => (
          <div key={t.id} className="bg-white dark:bg-slate-800 p-4 rounded shadow border-l-4 border-indigo-500">
            <p className="font-semibold">Ticket {t.id.slice(0, 6)}</p>
            <p className="text-sm text-gray-500 dark:text-slate-400">{t.status}</p>
            <p className="text-xs text-gray-400">{t.items?.length || 0} items</p>
            <div className="mt-2 flex gap-2">
              {t.status === 'NEW' && <button onClick={() => start.mutate(t.id)} className="bg-blue-600 text-white px-2 py-1 rounded text-xs">Start</button>}
              {t.status !== 'DONE' && <button onClick={() => bump.mutate(t.id)} className="bg-green-600 text-white px-2 py-1 rounded text-xs">Bump</button>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
