import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import api from '../lib/api';

const money = (cents: number) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(cents / 100);

export default function PublicOrderPage() {
  const { token = '' } = useParams();
  const [cart, setCart] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState('');
  const [placed, setPlaced] = useState<{ orderNumber: number; total: number } | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-menu', token],
    queryFn: async () => (await api.get(`/public/tables/${token}`)).data,
    retry: 1,
  });

  const items: any[] = useMemo(
    () => (data?.categories || []).flatMap((c: any) => c.menuItems || []),
    [data],
  );
  const itemsById = useMemo(
    () => Object.fromEntries(items.map((i: any) => [i.id, i])),
    [items],
  );
  const cartLines = useMemo(
    () =>
      Object.entries(cart)
        .filter(([, qty]) => qty > 0)
        .map(([id, qty]) => ({ item: itemsById[id], qty }))
        .filter((l) => l.item),
    [cart, itemsById],
  );
  const total = useMemo(
    () => cartLines.reduce((sum, l) => sum + l.item.price * l.qty, 0),
    [cartLines],
  );

  const add = (id: string, delta: number) =>
    setCart((prev) => ({ ...prev, [id]: Math.max(0, (prev[id] || 0) + delta) }));

  const place = useMutation({
    mutationFn: async () =>
      (
        await api.post(`/public/tables/${token}/orders`, {
          notes: notes || undefined,
          items: cartLines.map((l) => ({ menuItemId: l.item.id, quantity: l.qty })),
        })
      ).data,
    onSuccess: (order) => {
      setPlaced({ orderNumber: order.orderNumber, total: order.total ?? total });
      setCart({});
      setNotes('');
    },
  });

  if (isLoading) {
    return <p className="p-8 text-center text-slate-500">Loading menu…</p>;
  }
  if (isError || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="card-elevated max-w-sm text-center">
          <p className="text-4xl mb-3">🍽️</p>
          <h1 className="text-xl font-bold mb-1">QR code not valid</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Ask a member of staff for a table QR code.
          </p>
        </div>
      </div>
    );
  }

  if (placed) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="card-elevated max-w-sm text-center">
          <p className="text-4xl mb-3">✅</p>
          <h1 className="text-xl font-bold mb-1">Order placed</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {data.restaurant.name} · Table {data.table.number} · order #{placed.orderNumber}
          </p>
          <p className="mt-2 font-semibold">{money(placed.total)}</p>
          <button className="btn-primary mt-4" onClick={() => setPlaced(null)}>
            Order more
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-40">
      <header className="sticky top-0 z-10 bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl border-b border-slate-200 dark:border-slate-700 px-4 py-3">
        <h1 className="text-lg font-bold">{data.restaurant.name}</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Table {data.table.number}
          {data.table.section ? ` · ${data.table.section}` : ''}
        </p>
      </header>

      <main className="max-w-2xl mx-auto p-4 space-y-6">
        {data.categories.map((c: any) => (
          <section key={c.id}>
            <h2 className="font-semibold text-base mb-2">{c.name}</h2>
            <div className="space-y-2">
              {(c.menuItems || []).map((item: any) => (
                <div key={item.id} className="card flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium truncate">{item.name}</p>
                    {item.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                        {item.description}
                      </p>
                    )}
                    <p className="text-sm font-semibold mt-0.5">{money(item.price)}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      className="btn-secondary !px-2 !py-1"
                      aria-label={`Remove one ${item.name}`}
                      disabled={!cart[item.id]}
                      onClick={() => add(item.id, -1)}
                    >
                      −
                    </button>
                    <span className="w-5 text-center text-sm tabular-nums">{cart[item.id] || 0}</span>
                    <button
                      className="btn-secondary !px-2 !py-1"
                      aria-label={`Add one ${item.name}`}
                      onClick={() => add(item.id, 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </main>

      <div className="fixed bottom-0 inset-x-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-t border-slate-200 dark:border-slate-700">
        <div className="max-w-2xl mx-auto p-4 space-y-2">
          <textarea
            className="input w-full"
            rows={2}
            placeholder="Order notes (allergies, preferences…)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <button
            className="btn-primary w-full"
            disabled={cartLines.length === 0 || place.isPending}
            onClick={() => place.mutate()}
          >
            {place.isPending ? 'Placing order…' : `Place order · ${money(total)}`}
          </button>
          {place.isError && (
            <p className="text-xs text-red-600 dark:text-red-400">
              Could not place the order. Please try again or call a waiter.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
