import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';

export default function Dashboard() {
  const { data } = useQuery({
    queryKey: ['sales-summary'],
    queryFn: async () => (await api.get('/reports/sales-summary')).data,
  });
  const { data: topItems } = useQuery({
    queryKey: ['top-items'],
    queryFn: async () => (await api.get('/reports/top-items')).data,
  });

  const stats = [
    { label: 'Total Orders', value: data?.count ?? 0, icon: '🧾', color: 'from-blue-500 to-blue-600' },
    { label: 'Revenue', value: `$${((data?.totalRevenue ?? 0) / 100).toFixed(2)}`, icon: '💰', color: 'from-green-500 to-green-600' },
    { label: 'Top Items', value: (topItems || []).length, icon: '⭐', color: 'from-amber-500 to-amber-600' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold animate-fade-in">Dashboard</h1>
        <p className="text-gray-500 dark:text-slate-400 dark:text-slate-400">Overview of your restaurant performance</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {stats.map((s) => (
          <div key={s.label} className="card flex items-center gap-4">
            <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${s.color} flex items-center justify-center text-2xl shadow`}>
              {s.icon}
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-slate-400 dark:text-slate-400">{s.label}</p>
              <p className="text-2xl font-bold animate-fade-in">{s.value}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="card">
        <h2 className="font-semibold mb-3">Top Selling Items</h2>
        <ul className="divide-y dark:divide-slate-700">
          {(topItems || []).slice(0, 5).map((t: any) => (
            <li key={t.menuItemId} className="py-2 flex justify-between">
              <span>{t.menuItem?.name}</span>
              <span className="text-sm text-gray-500 dark:text-slate-400">qty {t._sum?.quantity}</span>
            </li>
          ))}
          {(!topItems || topItems.length === 0) && <li className="py-4 text-center text-gray-400">No data yet</li>}
        </ul>
      </div>
    </div>
  );
}
