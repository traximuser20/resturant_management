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
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold animate-fade-in bg-gradient-to-r from-indigo-600 to-indigo-400 bg-clip-text text-transparent">Inventory & Stock</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Track ingredients and low-stock alerts</p>
      </div>
      <div className="card-elevated flex gap-2 flex-wrap items-center">
        <input className="input" placeholder="Ingredient" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="input w-20" placeholder="Unit" value={unit} onChange={(e) => setUnit(e.target.value)} />
        <input className="input w-24" placeholder="Min" value={minStock} onChange={(e) => setMinStock(e.target.value)} />
        <button onClick={() => create.mutate()} className="btn-primary">+ Add</button>
      </div>
      <div className="card overflow-hidden p-0">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-700/50">
            <tr>
              <th className="p-3 text-left font-medium">Ingredient</th>
              <th className="p-3 text-center font-medium">Unit</th>
              <th className="p-3 text-center font-medium">Stock</th>
              <th className="p-3 text-center font-medium">Min</th>
              <th className="p-3 text-center font-medium">Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y dark:divide-slate-700">
            {(ingredients || []).map((i: any) => (
              <tr key={i.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition">
                <td className="p-3 font-medium">{i.name}</td>
                <td className="p-3 text-center text-slate-500">{i.unit}</td>
                <td className={`p-3 text-center font-bold ${i.currentStock <= i.minStock ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}>{i.currentStock}</td>
                <td className="p-3 text-center text-slate-500">{i.minStock}</td>
                <td className="p-3 text-center space-x-2">
                  <button onClick={() => adjust.mutate({ id: i.id, quantity: 1, type: 'IN' })} className="text-emerald-600 hover:text-emerald-700 font-bold">+1</button>
                  <button onClick={() => adjust.mutate({ id: i.id, quantity: 1, type: 'OUT' })} className="text-red-600 hover:text-red-700 font-bold">-1</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {(!ingredients || ingredients.length === 0) && <div className="p-6 text-center text-slate-400">No ingredients.</div>}
      </div>
    </div>
  );
}
