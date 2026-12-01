import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';

export default function OrdersPage() {
  const { data: orders } = useQuery({
    queryKey: ['orders'],
    queryFn: async () => (await api.get('/orders')).data,
  });
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Orders</h1>
      <div className="space-y-3">
        {(orders || []).map((o: any) => (
          <div key={o.id} className="bg-white p-4 rounded shadow flex justify-between">
            <div>
              <p className="font-semibold">Order #{o.orderNumber}</p>
              <p className="text-sm text-gray-500">{o.type} - {o.status}</p>
            </div>
            <p className="font-bold">${(o.total / 100).toFixed(2)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
