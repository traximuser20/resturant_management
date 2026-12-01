import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import api from '../lib/api';

export default function InventoryPage() {
  const qc = useQueryClient();
  const { data: ingredients } = useQuery({ queryKey: ['ingredients'], queryFn: async () => (await api.get('/inventory/ingredients')).data });
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('kg');
  const [minStock, setMinStock] = useState('0');

  const create = useMutation({
    mutationFn: async () => api.post('/inventory/ingredients', { name, unit, minStock: +minStock, currentStock: 0 }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['ingredients'] }); setName(''); },
  });

  const adjust = useMutation({
    mutationFn: async ({ id, quantity, type }: any) => api.post(`/inventory/ingredients/${id}/adjust`, { quantity, type }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ingredients'] }),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold animate-fade-in">Inventory & Stock</h1>
      <div className="flex gap-2">
        <input className="border p-2 rounded dark:bg-slate-700 dark:text-white dark:border-slate-600" placeholder="Ingredient" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="border p-2 rounded dark:bg-slate-700 dark:text-white dark:border-slate-600 w-20" placeholder="Unit" value={unit} onChange={(e) => setUnit(e.target.value)} />
        <input className="border p-2 rounded dark:bg-slate-700 dark:text-white dark:border-slate-600 w-24" placeholder="Min" value={minStock} onChange={(e) => setMinStock(e.target.value)} />
        <button onClick={() => create.mutate()} className="bg-indigo-600 text-white px-4 rounded">Add</button>
      </div>
      <div className="bg-white dark:bg-slate-800 rounded shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-700"><tr><th className="p-2 text-left">Name</th><th className="p-2">Unit</th><th className="p-2">Stock</th><th className="p-2">Min</th><th className="p-2">Adjust</th></tr></thead>
          <tbody>
            {(ingredients || []).map((i: any) => (
              <tr key={i.id} className="border-t">
                <td className="p-2">{i.name}</td>
                <td className="p-2 text-center">{i.unit}</td>
                <td className={`p-2 text-center ${i.currentStock <= i.minStock ? 'text-red-600 font-bold' : ''}`}>{i.currentStock}</td>
                <td className="p-2 text-center">{i.minStock}</td>
                <td className="p-2 text-center">
                  <button onClick={() => adjust.mutate({ id: i.id, quantity: 1, type: 'IN' })} className="text-green-600 mr-2">+1</button>
                  <button onClick={() => adjust.mutate({ id: i.id, quantity: 1, type: 'OUT' })} className="text-red-600">-1</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
