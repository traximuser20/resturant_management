import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';

export default function BillingPage() {
  const qc = useQueryClient();
  const { data: invoices } = useQuery({
    queryKey: ['invoices'],
    queryFn: async () => (await api.get('/billing/invoices')).data,
  });

  const pay = useMutation({
    mutationFn: async (inv: any) =>
      api.post(`/billing/invoices/${inv.id}/payments`, { method: 'CASH', amount: inv.total }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['invoices'] }),
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold animate-fade-in bg-gradient-to-r from-indigo-600 to-indigo-400 bg-clip-text text-transparent">
          Billing & Invoices
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Invoices and payments</p>
      </div>
      <div className="space-y-3 stagger">
        {(invoices || []).map((inv: any) => (
          <div
            key={inv.id}
            className="card flex justify-between items-center hover:scale-[1.01] transition-transform"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-900/40 flex items-center justify-center text-xl">
                💳
              </div>
              <div>
                <p className="font-semibold">{inv.invoiceNumber}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">Status: {inv.status}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <p className="font-bold text-lg text-indigo-600 dark:text-indigo-400">
                ${(inv.total / 100).toFixed(2)}
              </p>
              {inv.status !== 'PAID' && (
                <button
                  onClick={() => pay.mutate(inv)}
                  className="bg-emerald-600 text-white px-4 py-1.5 rounded-xl text-sm font-medium shadow hover:bg-emerald-700 transition"
                >
                  Pay
                </button>
              )}
            </div>
          </div>
        ))}
        {(!invoices || invoices.length === 0) && (
          <div className="card text-center text-slate-400 py-10">No invoices yet.</div>
        )}
      </div>
    </div>
  );
}
