import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import api from '../lib/api';

export default function MenuPage() {
  const qc = useQueryClient();
  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/menu/categories')).data,
  });
  const { data: items } = useQuery({
    queryKey: ['menu-items'],
    queryFn: async () => (await api.get('/menu/items')).data,
  });
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [categoryId, setCategoryId] = useState('');

  const createItem = useMutation({
    mutationFn: async () =>
      api.post('/menu/items', {
        name,
        price: Math.round(+price * 100),
        categoryId: categoryId || undefined,
        isAvailable: true,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['menu-items'] });
      setName('');
      setPrice('');
    },
  });

  const createCat = useMutation({
    mutationFn: async (n: string) => api.post('/menu/categories', { name: n }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['categories'] }),
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold animate-fade-in bg-gradient-to-r from-indigo-600 to-indigo-400 bg-clip-text text-transparent">
          Menu Management
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Categories and items</p>
      </div>
      <div className="card-elevated flex gap-2 flex-wrap items-center">
        <input
          className="input"
          placeholder="New category"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              createCat.mutate((e.target as any).value);
              (e.target as any).value = '';
            }
          }}
        />
        <input
          className="input"
          placeholder="Item name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className="input w-24"
          placeholder="Price"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
        <select
          className="input"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
        >
          <option value="">Category</option>
          {(categories || []).map((c: any) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button onClick={() => createItem.mutate()} className="btn-primary">
          + Add Item
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger">
        {(items || []).map((it: any) => (
          <div key={it.id} className="card hover:scale-[1.02] transition-transform group">
            <div className="flex justify-between items-start">
              <h3 className="font-semibold text-lg">{it.name}</h3>
              <span
                className={`text-xs px-2 py-0.5 rounded-full ${it.isAvailable ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'}`}
              >
                {it.isAvailable ? 'Available' : 'Off'}
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
              {it.description || 'No description'}
            </p>
            <div className="mt-3 flex justify-between items-center">
              <p className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
                ${(it.price / 100).toFixed(2)}
              </p>
              <span className="text-xs text-slate-400">{it.station || '—'}</span>
            </div>
          </div>
        ))}
        {(!items || items.length === 0) && (
          <div className="card text-center text-slate-400 py-10 col-span-3">No menu items yet.</div>
        )}
      </div>
    </div>
  );
}
