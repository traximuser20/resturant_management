import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import api from '../lib/api';

export default function MenuPage() {
  const qc = useQueryClient();
  const { data: categories } = useQuery({ queryKey: ['categories'], queryFn: async () => (await api.get('/menu/categories')).data });
  const { data: items } = useQuery({ queryKey: ['menu-items'], queryFn: async () => (await api.get('/menu/items')).data });
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [categoryId, setCategoryId] = useState('');

  const createItem = useMutation({
    mutationFn: async () => api.post('/menu/items', { name, price: Math.round(+price * 100), categoryId: categoryId || undefined, isAvailable: true }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['menu-items'] }); setName(''); setPrice(''); },
  });

  const createCat = useMutation({
    mutationFn: async (n: string) => api.post('/menu/categories', { name: n }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['categories'] }),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold animate-fade-in">Menu Management</h1>
      <div className="bg-white dark:bg-slate-800 p-4 rounded shadow flex gap-2 flex-wrap">
        <input className="border p-2 rounded dark:bg-slate-700 dark:text-white dark:border-slate-600" placeholder="New category" onKeyDown={(e) => { if (e.key === 'Enter') { createCat.mutate((e.target as any).value); (e.target as any).value = ''; } }} />
        <input className="border p-2 rounded dark:bg-slate-700 dark:text-white dark:border-slate-600" placeholder="Item name" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="border p-2 rounded dark:bg-slate-700 dark:text-white dark:border-slate-600 w-24" placeholder="Price" value={price} onChange={(e) => setPrice(e.target.value)} />
        <select className="border p-2 rounded dark:bg-slate-700 dark:text-white dark:border-slate-600" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">Category</option>
          {(categories || []).map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button onClick={() => createItem.mutate()} className="bg-indigo-600 text-white px-4 rounded">Add Item</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(items || []).map((it: any) => (
          <div key={it.id} className="bg-white dark:bg-slate-800 p-4 rounded shadow">
            <h3 className="font-semibold">{it.name}</h3>
            <p className="text-gray-500 dark:text-slate-400 text-sm">{it.description}</p>
            <p className="text-indigo-600 font-bold mt-2">${(it.price / 100).toFixed(2)}</p>
            <span className={`text-xs ${it.isAvailable ? 'text-green-600' : 'text-red-600'}`}>{it.isAvailable ? 'Available' : 'Unavailable'}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
