import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';

export default function KDSPage() {
  const { data: tickets } = useQuery({
    queryKey: ['kds-tickets'],
    queryFn: async () => (await api.get('/kds/tickets')).data,
  });
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Kitchen Display</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(tickets || []).map((t: any) => (
          <div key={t.id} className="bg-white p-4 rounded shadow border-l-4 border-orange-500">
            <p className="font-semibold">Ticket {t.id.slice(0, 6)}</p>
            <p className="text-sm text-gray-500">{t.status}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
