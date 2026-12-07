import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';

export default function CrmPage() {
  const { data: customers } = useQuery({
    queryKey: ['customers'],
    queryFn: async () => (await api.get('/crm/customers')).data,
  });
  const { data: reviews } = useQuery({
    queryKey: ['reviews'],
    queryFn: async () => (await api.get('/crm/reviews')).data,
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold animate-fade-in bg-gradient-to-r from-indigo-600 to-indigo-400 bg-clip-text text-transparent">
          Customer CRM
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Profiles, loyalty and reviews</p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card">
          <h2 className="font-semibold mb-3 flex items-center gap-2">👥 Customers</h2>
          <div className="space-y-2">
            {(customers || []).map((c: any) => (
              <div
                key={c.id}
                className="flex justify-between items-center p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40"
              >
                <div>
                  <p className="font-medium">{c.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{c.email}</p>
                </div>
                <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                  {c.loyaltyPoints} pts
                </span>
              </div>
            ))}
            {(!customers || customers.length === 0) && (
              <p className="text-slate-400 text-center py-4">No customers.</p>
            )}
          </div>
        </div>
        <div className="card">
          <h2 className="font-semibold mb-3 flex items-center gap-2">⭐ Reviews</h2>
          <div className="space-y-2">
            {(reviews || []).map((r: any) => (
              <div key={r.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-amber-500">{'★'.repeat(r.rating)}</span>
                  <span className="text-xs text-slate-400">{r.rating}/5</span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300">{r.comment}</p>
              </div>
            ))}
            {(!reviews || reviews.length === 0) && (
              <p className="text-slate-400 text-center py-4">No reviews.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
