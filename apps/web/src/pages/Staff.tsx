import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';

export default function StaffPage() {
  const { data: shifts } = useQuery({
    queryKey: ['shifts'],
    queryFn: async () => (await api.get('/staff/shifts')).data,
  });
  const { data: attendance } = useQuery({
    queryKey: ['attendance'],
    queryFn: async () => (await api.get('/staff/attendance')).data,
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold animate-fade-in bg-gradient-to-r from-indigo-600 to-indigo-400 bg-clip-text text-transparent">
          Staff Management
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Shifts and attendance</p>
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
    </div>
  );
}
