import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';

export default function BillingPage() {
  const qc = useQueryClient();
  const { data: invoices } = useQuery({ queryKey: ['invoices'], queryFn: async () => (await api.get('/billing/invoices')).data });

  const pay = useMutation({
    mutationFn: async (inv: any) => api.post(`/billing/invoices/${inv.id}/payments`, { method: 'CASH', amount: inv.total }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['invoices'] }),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold animate-fade-in">Billing & Invoices</h1>
      <div className="space-y-2">
        {(invoices || []).map((inv: any) => (
          <div key={inv.id} className="bg-white dark:bg-slate-800 p-4 rounded shadow flex justify-between items-center">
            <div>
              <p className="font-semibold">{inv.invoiceNumber}</p>
              <p className="text-sm text-gray-500 dark:text-slate-400">Status: {inv.status}</p>
            </div>
            <div className="flex items-center gap-3">
              <p className="font-bold">${(inv.total / 100).toFixed(2)}</p>
              {inv.status !== 'PAID' && (
                <button onClick={() => pay.mutate(inv)} className="bg-green-600 text-white px-3 py-1 rounded text-sm">Pay</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
