import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import api from '../lib/api';
import { socket } from '../lib/socket';
import { useEffect } from 'react';

export default function OrdersPage() {
  const qc = useQueryClient();
  const { data: ordersRes } = useQuery({
    queryKey: ['orders'],
    queryFn: async () => (await api.get('/orders')).data,
  });
  const orders = ordersRes?.data || ordersRes;
  const { data: menuItems } = useQuery({
    queryKey: ['menu-items'],
    queryFn: async () => (await api.get('/menu/items')).data,
  });
  const { data: tables } = useQuery({
    queryKey: ['tables'],
    queryFn: async () => (await api.get('/tables')).data,
  });

  const [type, setType] = useState('DINE_IN');
  const [tableId, setTableId] = useState('');
  const [selectedItem, setSelectedItem] = useState('');
  const [qty, setQty] = useState('1');

  useEffect(() => {
    socket.on('order:created', () => qc.invalidateQueries({ queryKey: ['orders'] }));
    socket.on('order:status', () => qc.invalidateQueries({ queryKey: ['orders'] }));
    return () => {
      socket.off('order:created');
      socket.off('order:status');
    };
  }, [qc]);

  const createOrder = useMutation({
    mutationFn: async () =>
      api.post('/orders', {
        type,
        tableId: tableId || undefined,
        items: [{ menuItemId: selectedItem, quantity: +qty }],
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }),
  });

  const changeStatus = useMutation({
    mutationFn: async ({ id, status }: any) => api.patch(`/orders/${id}/status`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }),
  });

  const statusColor: any = {
    PENDING: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    CONFIRMED: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
    PREPARING: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
    READY: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    SERVED: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300',
    PAID: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
    CANCELLED: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold animate-fade-in bg-gradient-to-r from-indigo-600 to-indigo-400 bg-clip-text text-transparent">
          Orders
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          Create and manage orders in real time
        </p>
      </div>
      <div className="card-elevated flex gap-2 flex-wrap items-center">
        <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
          <option>DINE_IN</option>
          <option>TAKEAWAY</option>
          <option>DELIVERY</option>
        </select>
        <select className="input" value={tableId} onChange={(e) => setTableId(e.target.value)}>
          <option value="">No table</option>
          {(tables || []).map((t: any) => (
            <option key={t.id} value={t.id}>
              Table {t.number}
            </option>
          ))}
        </select>
        <select
          className="input"
          value={selectedItem}
          onChange={(e) => setSelectedItem(e.target.value)}
        >
          <option value="">Select item</option>
          {(menuItems || []).map((m: any) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
        <input className="input w-20" value={qty} onChange={(e) => setQty(e.target.value)} />
        <button onClick={() => createOrder.mutate()} className="btn-primary">
          + Create Order
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 stagger">
        {(orders || []).map((o: any) => (
          <div key={o.id} className="card hover:scale-[1.01] transition-transform">
            <div className="flex justify-between items-start mb-2">
              <div>
                <p className="font-bold text-lg">Order #{o.orderNumber}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {o.type} · {o.items?.length || 0} items
                </p>
              </div>
              <span
                className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusColor[o.status]}`}
              >
                {o.status}
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">
              {o.items?.map((i: any) => `${i.quantity}× ${i.menuItem?.name}`).join(', ')}
            </p>
            <div className="flex justify-between items-center">
              <select
                className="input text-sm"
                value={o.status}
                onChange={(e) => changeStatus.mutate({ id: o.id, status: e.target.value })}
              >
                {['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'SERVED', 'PAID', 'CANCELLED'].map(
                  (s) => (
                    <option key={s}>{s}</option>
                  ),
                )}
              </select>
              <p className="font-bold text-lg text-indigo-600 dark:text-indigo-400">
                ${(o.total / 100).toFixed(2)}
              </p>
            </div>
          </div>
        ))}
        {(!orders || orders.length === 0) && (
          <div className="card text-center text-slate-400 py-10 col-span-2">
            No orders yet. Create one above.
          </div>
        )}
      </div>
    </div>
  );
}
