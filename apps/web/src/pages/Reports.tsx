import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';

export default function ReportsPage() {
  const { data: summary } = useQuery({ queryKey: ['sales-summary'], queryFn: async () => (await api.get('/reports/sales-summary')).data });
  const { data: topItems } = useQuery({ queryKey: ['top-items'], queryFn: async () => (await api.get('/reports/top-items')).data });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold animate-fade-in">Reports & Analytics</h1>
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded shadow">
          <p className="text-gray-500 dark:text-slate-400">Orders</p>
          <p className="text-3xl font-bold animate-fade-in">{summary?.count ?? 0}</p>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded shadow">
          <p className="text-gray-500 dark:text-slate-400">Revenue</p>
          <p className="text-3xl font-bold animate-fade-in">${((summary?.totalRevenue ?? 0) / 100).toFixed(2)}</p>
        </div>
      </div>
      <div className="bg-white dark:bg-slate-800 p-4 rounded shadow">
        <h2 className="font-semibold mb-2">Top Items</h2>
        <ul className="divide-y">
          {(topItems || []).map((t: any) => (
            <li key={t.menuItemId} className="py-2 flex justify-between">
              <span>{t.menuItem?.name}</span>
              <span className="text-sm text-gray-500 dark:text-slate-400">qty {t._sum?.quantity} · ${((t._sum?.totalPrice || 0) / 100).toFixed(2)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
