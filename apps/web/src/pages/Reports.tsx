import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export default function ReportsPage() {
  const { data: summary } = useQuery({ queryKey: ['sales-summary'], queryFn: async () => (await api.get('/reports/sales-summary')).data });
  const { data: topItems } = useQuery({ queryKey: ['top-items'], queryFn: async () => (await api.get('/reports/top-items')).data });
  const { data: byHour } = useQuery({ queryKey: ['sales-by-hour'], queryFn: async () => (await api.get('/reports/sales-by-hour')).data });

  const chartData = Object.entries(byHour || {}).map(([h, v]) => ({ hour: `${h}:00`, revenue: (v as number) / 100 }));

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold animate-fade-in">Reports & Analytics</h1>
        <p className="text-slate-500 dark:text-slate-400">Sales performance overview</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="card-elevated">
          <p className="text-sm text-slate-500 dark:text-slate-400">Total Orders</p>
          <p className="text-4xl font-bold text-indigo-600 dark:text-indigo-400">{summary?.count ?? 0}</p>
        </div>
        <div className="card-elevated">
          <p className="text-sm text-slate-500 dark:text-slate-400">Total Revenue</p>
          <p className="text-4xl font-bold text-emerald-600 dark:text-emerald-400">${((summary?.totalRevenue ?? 0) / 100).toFixed(2)}</p>
        </div>
      </div>
      <div className="card">
        <h2 className="font-semibold mb-3">Revenue by Hour</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="hour" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="revenue" fill="#4f46e5" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="card">
        <h2 className="font-semibold mb-3">Top Selling Items</h2>
        <ul className="divide-y dark:divide-slate-700">
          {(topItems || []).map((t: any) => (
            <li key={t.menuItemId} className="py-3 flex justify-between items-center">
              <span className="font-medium">{t.menuItem?.name}</span>
              <span className="text-sm text-slate-500 dark:text-slate-400">qty {t._sum?.quantity} · ${((t._sum?.totalPrice || 0) / 100).toFixed(2)}</span>
            </li>
          ))}
          {(!topItems || topItems.length === 0) && <li className="py-4 text-center text-slate-400">No data yet</li>}
        </ul>
      </div>
    </div>
  );
}
