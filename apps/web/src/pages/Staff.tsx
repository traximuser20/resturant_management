import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import api from '../lib/api';

const money = (cents: number) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(cents / 100);

export default function StaffPage() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const qs = params.toString() ? `?${params.toString()}` : '';

  const { data: shifts } = useQuery({
    queryKey: ['shifts'],
    queryFn: async () => (await api.get('/staff/shifts')).data,
  });
  const { data: attendance } = useQuery({
    queryKey: ['attendance'],
    queryFn: async () => (await api.get('/staff/attendance')).data,
  });
  const { data: metrics } = useQuery({
    queryKey: ['staff-metrics', from, to],
    queryFn: async () => (await api.get(`/staff/metrics${qs}`)).data,
  });
  const { data: payroll } = useQuery({
    queryKey: ['payroll'],
    queryFn: async () => (await api.get('/staff/payroll')).data,
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold animate-fade-in bg-gradient-to-r from-indigo-600 to-indigo-400 bg-clip-text text-transparent">
          Staff Management
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Shifts, attendance and performance</p>
      </div>

      <div className="card">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
          <h2 className="font-semibold flex items-center gap-2">📈 Staff performance</h2>
          <div className="flex gap-2 items-end">
            <label className="text-xs text-slate-500 dark:text-slate-400">
              From
              <input
                type="date"
                className="input block"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </label>
            <label className="text-xs text-slate-500 dark:text-slate-400">
              To
              <input
                type="date"
                className="input block"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </label>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                <th className="py-2 pr-3">Staff</th>
                <th className="py-2 pr-3">Role</th>
                <th className="py-2 pr-3 text-right">Orders</th>
                <th className="py-2 pr-3 text-right">Revenue</th>
                <th className="py-2 pr-3 text-right">Avg order</th>
                <th className="py-2 pr-3 text-right">Hours</th>
                <th className="py-2 text-right">Shifts</th>
              </tr>
            </thead>
            <tbody>
              {(metrics || []).map((m: any) => (
                <tr
                  key={m.userId}
                  className="border-b border-slate-100 dark:border-slate-800 last:border-0"
                >
                  <td className="py-2 pr-3 font-medium">{m.name}</td>
                  <td className="py-2 pr-3 text-xs text-slate-500 dark:text-slate-400">{m.role}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{m.orders}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{money(m.revenue)}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{money(m.avgOrder)}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{m.hoursWorked.toFixed(2)}</td>
                  <td className="py-2 text-right tabular-nums">{m.shiftsWorked}</td>
                </tr>
              ))}
              {(!metrics || metrics.length === 0) && (
                <tr>
                  <td colSpan={7} className="py-4 text-center text-slate-400">
                    No performance data.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card">
          <h2 className="font-semibold mb-3 flex items-center gap-2">🗓️ Shifts</h2>
          <div className="space-y-2">
            {(shifts || []).map((s: any) => (
              <div
                key={s.id}
                className="flex justify-between items-center p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40"
              >
                <div>
                  <p className="font-medium">
                    {s.user?.firstName} {s.user?.lastName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {new Date(s.startTime).toLocaleString()} →{' '}
                    {new Date(s.endTime).toLocaleString()}
                  </p>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                  {s.status}
                </span>
              </div>
            ))}
            {(!shifts || shifts.length === 0) && (
              <p className="text-slate-400 text-center py-4">No shifts.</p>
            )}
          </div>
        </div>
        <div className="card">
          <h2 className="font-semibold mb-3 flex items-center gap-2">⏱️ Attendance</h2>
          <div className="space-y-2">
            {(attendance || []).map((a: any) => (
              <div
                key={a.id}
                className="flex justify-between items-center p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40"
              >
                <div>
                  <p className="font-medium">
                    {a.user?.firstName} {a.user?.lastName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {a.clockIn ? new Date(a.clockIn).toLocaleString() : '—'}
                  </p>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                  {a.status}
                </span>
              </div>
            ))}
            {(!attendance || attendance.length === 0) && (
              <p className="text-slate-400 text-center py-4">No attendance records.</p>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold mb-3 flex items-center gap-2">💰 Payroll</h2>
        <ul className="divide-y dark:divide-slate-700">
          {(payroll || []).map((p: any) => (
            <li key={p.id} className="py-2 flex justify-between items-center">
              <div>
                <p className="font-medium">
                  {p.user?.firstName} {p.user?.lastName}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {new Date(p.periodStart).toLocaleDateString()} →{' '}
                  {new Date(p.periodEnd).toLocaleDateString()} · {p.hoursWorked}h @{' '}
                  {money(p.hourlyRate)}/h
                </p>
              </div>
              <span className="font-semibold">{money(p.totalPay)}</span>
            </li>
          ))}
          {(!payroll || payroll.length === 0) && (
            <li className="py-4 text-center text-slate-400">No payroll records.</li>
          )}
        </ul>
      </div>
    </div>
  );
}
