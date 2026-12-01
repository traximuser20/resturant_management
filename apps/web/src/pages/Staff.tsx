import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';

export default function StaffPage() {
  const { data: shifts } = useQuery({ queryKey: ['shifts'], queryFn: async () => (await api.get('/staff/shifts')).data });
  const { data: attendance } = useQuery({ queryKey: ['attendance'], queryFn: async () => (await api.get('/staff/attendance')).data });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold animate-fade-in">Staff Management</h1>
      <div>
        <h2 className="font-semibold mb-2">Shifts</h2>
        <div className="bg-white dark:bg-slate-800 rounded shadow divide-y">
          {(shifts || []).map((s: any) => (
            <div key={s.id} className="p-3 flex justify-between">
              <span>{s.user?.firstName} {s.user?.lastName}</span>
              <span className="text-sm text-gray-500 dark:text-slate-400">{new Date(s.startTime).toLocaleString()} - {new Date(s.endTime).toLocaleString()}</span>
              <span className="text-sm text-indigo-600">{s.status}</span>
            </div>
          ))}
        </div>
      </div>
      <div>
        <h2 className="font-semibold mb-2">Attendance</h2>
        <div className="bg-white dark:bg-slate-800 rounded shadow divide-y">
          {(attendance || []).map((a: any) => (
            <div key={a.id} className="p-3 flex justify-between">
              <span>{a.user?.firstName} {a.user?.lastName}</span>
              <span className="text-sm text-gray-500 dark:text-slate-400">{a.clockIn ? new Date(a.clockIn).toLocaleString() : '-'}</span>
              <span className="text-sm">{a.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
