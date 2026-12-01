import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/auth';

const nav = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/orders', label: 'Orders' },
  { to: '/kds', label: 'Kitchen (KDS)' },
  { to: '/menu', label: 'Menu' },
  { to: '/tables', label: 'Tables' },
  { to: '/reservations', label: 'Reservations' },
  { to: '/inventory', label: 'Inventory' },
  { to: '/billing', label: 'Billing' },
  { to: '/staff', label: 'Staff' },
  { to: '/crm', label: 'Customers' },
  { to: '/reports', label: 'Reports' },
];

export default function Layout() {
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  return (
    <div className="flex min-h-screen bg-gray-100">
      <aside className="w-56 bg-orange-700 text-white p-4 space-y-1">
        <h2 className="text-xl font-bold mb-4">Restaurant</h2>
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} className={({ isActive }) => `block px-3 py-2 rounded ${isActive ? 'bg-orange-900' : 'hover:bg-orange-600'}`}>
            {n.label}
          </NavLink>
        ))}
        <button onClick={() => { logout(); navigate('/login'); }} className="mt-6 w-full text-left px-3 py-2 rounded hover:bg-orange-600">
          Logout
        </button>
      </aside>
      <main className="flex-1 p-6 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
