import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';

export default function Dashboard() {
  const { data } = useQuery({
    queryKey: ['sales-summary'],
    queryFn: async () => (await api.get('/reports/sales-summary')).data,
  });
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Dashboard</h1>
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded shadow">
          <p className="text-gray-500">Orders</p>
          <p className="text-3xl font-bold">{data?.count ?? 0}</p>
        </div>
        <div className="bg-white p-4 rounded shadow">
          <p className="text-gray-500">Revenue</p>
          <p className="text-3xl font-bold">${((data?.totalRevenue ?? 0) / 100).toFixed(2)}</p>
        </div>
      </div>
    </div>
  );
}
