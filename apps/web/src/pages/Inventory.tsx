import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import api from '../lib/api';

export default function InventoryPage() {
  const qc = useQueryClient();
  const { data: ingredients } = useQuery({
    queryKey: ['ingredients'],
    queryFn: async () => (await api.get('/inventory/ingredients')).data,
  });
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('kg');
  const [minStock, setMinStock] = useState('0');

  const create = useMutation({
    mutationFn: async () =>
      api.post('/inventory/ingredients', { name, unit, minStock: +minStock, currentStock: 0 }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ingredients'] });
      setName('');
    },
  });
  const adjust = useMutation({
    mutationFn: async ({ id, quantity, type }: any) =>
      api.post(`/inventory/ingredients/${id}/adjust`, { quantity, type }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ingredients'] }),
  });

  const lowStock = (ingredients || []).filter((i: any) => i.currentStock <= i.minStock);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-bold animate-fade-in bg-gradient-to-r from-indigo-600 to-indigo-400 bg-clip-text text-transparent">
            Inventory & Stock
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Track ingredients, stock levels and low-stock alerts
          </p>
        </div>
        {lowStock.length > 0 && (
          <div className="animate-pulse-soft bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 px-4 py-2 rounded-xl text-sm font-medium">
            ⚠️ {lowStock.length} low-stock alert{lowStock.length > 1 ? 's' : ''}
          </div>
        )}
      </div>

      <div className="card-elevated flex gap-2 flex-wrap items-center">
        <input
          className="input"
          placeholder="Ingredient name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className="input w-20"
          placeholder="Unit"
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
        />
        <input
          className="input w-24"
          placeholder="Min stock"
          value={minStock}
          onChange={(e) => setMinStock(e.target.value)}
        />
        <button onClick={() => create.mutate()} className="btn-primary">
          + Add Ingredient
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 stagger">
        {(ingredients || []).map((i: any) => {
          const pct =
            i.minStock > 0 ? Math.min(100, (i.currentStock / (i.minStock * 3)) * 100) : 100;
          const isLow = i.currentStock <= i.minStock;
          return (
            <div
              key={i.id}
              className={`card hover:scale-[1.02] transition-transform ${isLow ? 'ring-2 ring-red-400' : ''}`}
            >
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl ${isLow ? 'bg-red-100 dark:bg-red-900/40' : 'bg-emerald-100 dark:bg-emerald-900/40'}`}
                  >
                    {isLow ? '⚠️' : '📦'}
                  </div>
                  <div>
                    <p className="font-semibold">{i.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{i.unit}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p
                    className={`text-2xl font-bold ${isLow ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}
                  >
                    {i.currentStock}
                  </p>
                  <p className="text-xs text-slate-400">min {i.minStock}</p>
                </div>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5 overflow-hidden">
                <div
                  className={`h-2.5 rounded-full transition-all duration-500 ${isLow ? 'bg-gradient-to-r from-red-400 to-red-600' : 'bg-gradient-to-r from-emerald-400 to-emerald-600'}`}
                  style={{ width: `${Math.max(5, pct)}%` }}
                />
              </div>
              <div className="flex justify-between mt-3">
                <button
                  onClick={() => adjust.mutate({ id: i.id, quantity: 1, type: 'IN' })}
                  className="text-xs px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 hover:bg-emerald-200 transition font-medium"
                >
                  + Add
                </button>
                <button
                  onClick={() => adjust.mutate({ id: i.id, quantity: 1, type: 'OUT' })}
                  className="text-xs px-3 py-1.5 rounded-lg bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 hover:bg-red-200 transition font-medium"
                >
                  - Remove
                </button>
              </div>
            </div>
          );
        })}
        {(!ingredients || ingredients.length === 0) && (
          <div className="card text-center text-slate-400 py-10 col-span-3">
            No ingredients yet.
          </div>
        )}
      </div>
    </div>
  );
}
