import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import api from '../lib/api';

const PAGE_SIZE = 50;

const ACTIONS = [
  'LOGIN',
  'PASSWORD_CHANGED',
  'ROLE_CHANGE',
  'USER_DELETED',
  'PAYMENT_REFUND',
];

export default function AuditPage() {
  const [action, setAction] = useState('');
  const [page, setPage] = useState(0);
  const params = new URLSearchParams();
  if (action) params.set('action', action);
  params.set('take', String(PAGE_SIZE));
  params.set('skip', String(page * PAGE_SIZE));

  const { data } = useQuery({
    queryKey: ['audit-logs', action, page],
    queryFn: async () => (await api.get(`/audit-logs?${params.toString()}`)).data,
  });

  const items: any[] = data?.items ?? [];
  const total: number = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold animate-fade-in bg-gradient-to-r from-slate-700 to-slate-500 bg-clip-text text-transparent">
          Audit Log
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          Sensitive actions recorded for this restaurant
        </p>
      </div>

      <div className="card-elevated flex items-end gap-2 flex-wrap">
        <label className="text-xs text-slate-500 dark:text-slate-400">
          Action
          <select
            className="input block"
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(0);
            }}
          >
            <option value="">All actions</option>
            {ACTIONS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </label>
        <span className="ml-auto text-xs text-slate-500 dark:text-slate-400">
          {total} entries
        </span>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
              <th className="py-2 pr-3">When</th>
              <th className="py-2 pr-3">Action</th>
              <th className="py-2 pr-3">Entity</th>
              <th className="py-2 pr-3">User</th>
              <th className="py-2 pr-3">IP</th>
              <th className="py-2">Details</th>
            </tr>
          </thead>
          <tbody>
            {items.map((row) => (
              <tr
                key={row.id}
                className="border-b border-slate-100 dark:border-slate-800 last:border-0"
              >
                <td className="py-2 pr-3 whitespace-nowrap text-slate-500 dark:text-slate-400">
                  {new Date(row.createdAt).toLocaleString()}
                </td>
                <td className="py-2 pr-3">
                  <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                    {row.action}
                  </span>
                </td>
                <td className="py-2 pr-3">
                  {row.entity}
                  {row.entityId ? (
                    <span className="text-xs text-slate-400"> · {row.entityId}</span>
                  ) : null}
                </td>
                <td className="py-2 pr-3">
                  {row.user ? `${row.user.firstName} ${row.user.lastName}` : '—'}
                </td>
                <td className="py-2 pr-3 text-slate-500 dark:text-slate-400">
                  {row.ip ?? '—'}
                </td>
                <td className="py-2 text-xs text-slate-500 dark:text-slate-400 max-w-[24rem] truncate">
                  {row.metadata ? JSON.stringify(row.metadata) : '—'}
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={6} className="py-6 text-center text-slate-400">
                  No audit entries.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between gap-2">
        <button
          className="btn-secondary disabled:opacity-50"
          disabled={page === 0}
          onClick={() => setPage((p) => Math.max(0, p - 1))}
        >
          ← Newer
        </button>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Page {page + 1} of {pages}
        </span>
        <button
          className="btn-secondary disabled:opacity-50"
          disabled={page + 1 >= pages}
          onClick={() => setPage((p) => p + 1)}
        >
          Older →
        </button>
      </div>
    </div>
  );
}
