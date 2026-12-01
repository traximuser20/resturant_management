import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import api from '../lib/api';
import { socket } from '../lib/socket';

export default function OrdersPage() {
  const qc = useQueryClient();
  useEffect(() => {
    socket.on('order:created', () => qc.invalidateQueries({ queryKey: ['orders'] }));
    socket.on('order:status', () => qc.invalidateQueries({ queryKey: ['orders'] }));
    return () => { socket.off('order:created'); socket.off('order:status'); };
  }, [qc]);
  const { data: orders } = useQuery({ queryKey: ['orders'], queryFn: async () => (await api.get('/orders')).data });
  const { data: menuItems } = useQuery({ queryKey: ['menu-items'], queryFn: async () => (await api.get('/menu/items')).data });
  const { data: tables } = useQuery({ queryKey: ['tables'], queryFn: async () => (await api.get('/tables')).data });

  const [type, setType] = useState('DINE_IN');
  const [tableId, setTableId] = useState('');
  const [selectedItem, setSelectedItem] = useState('');
  const [qty, setQty] = useState('1');

  const createOrder = useMutation({
    mutationFn: async () => api.post('/orders', { type, tableId: tableId || undefined, items: [{ menuItemId: selectedItem, quantity: +qty }] }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }),
  });

  const changeStatus = useMutation({
    mutationFn: async ({ id, status }: any) => api.patch(`/orders/${id}/status`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold animate-fade-in">Orders</h1>
      <div className="bg-white dark:bg-slate-800 p-4 rounded shadow flex gap-2 flex-wrap items-center">
        <select className="border p-2 rounded dark:bg-slate-700 dark:text-white dark:border-slate-600" value={type} onChange={(e) => setType(e.target.value)}>
          <option>DINE_IN</option><option>TAKEAWAY</option><option>DELIVERY</option>
        </select>
        <select className="border p-2 rounded dark:bg-slate-700 dark:text-white dark:border-slate-600" value={tableId} onChange={(e) => setTableId(e.target.value)}>
          <option value="">No table</option>
          {(tables || []).map((t: any) => <option key={t.id} value={t.id}>Table {t.number}</option>)}
        </select>
        <select className="border p-2 rounded dark:bg-slate-700 dark:text-white dark:border-slate-600" value={selectedItem} onChange={(e) => setSelectedItem(e.target.value)}>
          <option value="">Item</option>
          {(menuItems || []).map((m: any) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <input className="border p-2 rounded dark:bg-slate-700 dark:text-white dark:border-slate-600 w-16" value={qty} onChange={(e) => setQty(e.target.value)} />
        <button onClick={() => createOrder.mutate()} className="bg-indigo-600 text-white px-4 rounded">Create Order</button>
      </div>
      <div className="space-y-2">
        {(orders || []).map((o: any) => (
          <div key={o.id} className="bg-white dark:bg-slate-800 p-4 rounded shadow flex justify-between items-center">
            <div>
              <p className="font-semibold">Order #{o.orderNumber} · {o.type}</p>
              <p className="text-sm text-gray-500 dark:text-slate-400">{o.items?.map((i: any) => i.menuItem?.name).join(', ')}</p>
            </div>
            <div className="flex items-center gap-2">
              <select className="border rounded p-1 dark:bg-slate-700 dark:text-white text-sm" value={o.status} onChange={(e) => changeStatus.mutate({ id: o.id, status: e.target.value })}>
                {['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'SERVED', 'PAID', 'CANCELLED'].map((s) => <option key={s}>{s}</option>)}
              </select>
              <p className="font-bold">${(o.total / 100).toFixed(2)}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
