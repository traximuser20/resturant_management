import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';

export default function CrmPage() {
  const { data: customers } = useQuery({ queryKey: ['customers'], queryFn: async () => (await api.get('/crm/customers')).data });
  const { data: reviews } = useQuery({ queryKey: ['reviews'], queryFn: async () => (await api.get('/crm/reviews')).data });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold animate-fade-in">Customer CRM</h1>
      <div>
        <h2 className="font-semibold mb-2">Customers</h2>
        <div className="bg-white dark:bg-slate-800 rounded shadow divide-y">
          {(customers || []).map((c: any) => (
            <div key={c.id} className="p-3 flex justify-between">
              <span>{c.name}</span>
              <span className="text-sm text-gray-500 dark:text-slate-400">{c.email} · {c.loyaltyPoints} pts</span>
            </div>
          ))}
        </div>
      </div>
      <div>
        <h2 className="font-semibold mb-2">Reviews</h2>
        <div className="bg-white dark:bg-slate-800 rounded shadow divide-y">
          {(reviews || []).map((r: any) => (
            <div key={r.id} className="p-3">
              <span className="font-semibold">{r.rating}/5</span>
              <p className="text-sm text-gray-600 dark:text-slate-300">{r.comment}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
