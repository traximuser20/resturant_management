import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import api from '../lib/api';
import { useToast } from '../lib/toast';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

const PIE_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#8b5cf6', '#ec4899'];

export default function ReportsPage() {
  const toast = useToast();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const qs = params.toString() ? `?${params.toString()}` : '';

  const { data: summary } = useQuery({
    queryKey: ['sales-summary', from, to],
    queryFn: async () => (await api.get(`/reports/sales-summary${qs}`)).data,
  });
  const { data: topItems } = useQuery({
    queryKey: ['top-items', from, to],
    queryFn: async () => (await api.get(`/reports/top-items${qs}`)).data,
  });
  const { data: byHour } = useQuery({
    queryKey: ['sales-by-hour', from, to],
    queryFn: async () => (await api.get(`/reports/sales-by-hour${qs}`)).data,
  });

  const download = async (path: string, filename: string) => {
    try {
      const res = await api.get(path, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data as Blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Export failed', 'Check the date range and try again');
    }
  };
  const today = new Date().toISOString().slice(0, 10);

  const chartData = Object.entries(byHour || {}).map(([h, v]) => ({
    hour: `${h}:00`,
    revenue: (v as number) / 100,
  }));

  const pieData = Object.entries(summary?.byStatus || {}).map(([name, value]) => ({ name, value }));

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold animate-fade-in bg-gradient-to-r from-indigo-600 to-indigo-400 bg-clip-text text-transparent">
          Reports & Analytics
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          Deep insights into your restaurant performance
        </p>
      </div>

      <div className="card-elevated flex gap-2 flex-wrap items-end">
        <label className="text-xs text-slate-500 dark:text-slate-400">
          From
          <input type="date" className="input block" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="text-xs text-slate-500 dark:text-slate-400">
          To
          <input type="date" className="input block" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <button
          className="btn-secondary"
          onClick={() => download(`/reports/export/orders.csv${qs}`, `orders-${today}.csv`)}
        >
          ⬇️ Export CSV
        </button>
        <button
          className="btn-primary"
          onClick={() => download(`/reports/export/sales.pdf${qs}`, `sales-${today}.pdf`)}
        >
          ⬇️ Export PDF
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 stagger">
        {[
          {
            label: 'Total Orders',
            value: summary?.count ?? 0,
            icon: '🧾',
            color: 'from-indigo-500 to-indigo-700',
            bg: 'bg-indigo-50 dark:bg-indigo-900/30',
          },
          {
            label: 'Revenue',
            value: `$${((summary?.totalRevenue ?? 0) / 100).toFixed(2)}`,
            icon: '💰',
            color: 'from-emerald-500 to-emerald-700',
            bg: 'bg-emerald-50 dark:bg-emerald-900/30',
          },
          {
            label: 'Avg Order',
            value: `$${((summary?.totalRevenue ?? 0) / (summary?.count || 1) / 100).toFixed(2)}`,
            icon: '📊',
            color: 'from-amber-500 to-amber-700',
            bg: 'bg-amber-50 dark:bg-amber-900/30',
          },
          {
            label: 'Paid',
            value: summary?.byStatus?.PAID ?? 0,
            icon: '✅',
            color: 'from-sky-500 to-sky-700',
            bg: 'bg-sky-50 dark:bg-sky-900/30',
          },
        ].map((s) => (
          <div
            key={s.label}
            className={`card card-solid ${s.bg} hover:scale-[1.02] transition-transform`}
          >
            <div className="flex items-center gap-4">
              <div
                className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${s.color} flex items-center justify-center text-xl shadow-lg text-white`}
              >
                {s.icon}
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {s.label}
                </p>
                <p className="text-2xl font-bold">{s.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card">
          <h2 className="font-semibold mb-3 flex items-center gap-2">📈 Revenue by Hour</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <defs>
                  <linearGradient id="barGrad2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#4338ca" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="hour" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: 'none' }} />
                <Bar dataKey="revenue" fill="url(#barGrad2)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <h2 className="font-semibold mb-3 flex items-center gap-2">🥧 Orders by Status</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label
                >
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, border: 'none' }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold mb-3 flex items-center gap-2">🏆 Top Selling Items</h2>
        <ul className="divide-y dark:divide-slate-700">
          {(topItems || []).map((t: any, i: number) => (
            <li key={t.menuItemId} className="py-3 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center text-xs font-bold shadow">
                  {i + 1}
                </span>
                <span className="font-medium">{t.menuItem?.name}</span>
              </div>
              <div className="text-right">
                <p className="font-bold text-indigo-600 dark:text-indigo-400">
                  ${((t._sum?.totalPrice || 0) / 100).toFixed(2)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">qty {t._sum?.quantity}</p>
              </div>
            </li>
          ))}
          {(!topItems || topItems.length === 0) && (
            <li className="py-4 text-center text-slate-400">No data yet</li>
          )}
        </ul>
      </div>
    </div>
  );
}
