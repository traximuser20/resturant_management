import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';

export default function MenuPage() {
  const { data: items } = useQuery({
    queryKey: ['menu-items'],
    queryFn: async () => (await api.get('/menu/items')).data,
  });
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Menu</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(items || []).map((it: any) => (
          <div key={it.id} className="bg-white p-4 rounded shadow">
            <h3 className="font-semibold">{it.name}</h3>
            <p className="text-gray-500 text-sm">{it.description}</p>
            <p className="text-orange-600 font-bold mt-2">${(it.price / 100).toFixed(2)}</p>
            <span className={`text-xs ${it.isAvailable ? 'text-green-600' : 'text-red-600'}`}>{it.isAvailable ? 'Available' : 'Unavailable'}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
