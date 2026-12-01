import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logout as logoutAction } from '../store/authSlice';
import { toggle as toggleTheme } from '../store/themeSlice';
import { setLang as setLangAction } from '../store/langSlice';
import { t } from '../lib/i18n';
import type { RootState, AppDispatch } from '../store';

const nav = [
  { to: '/dashboard', key: 'dashboard' },
  { to: '/orders', key: 'orders' },
  { to: '/kds', key: 'kds' },
  { to: '/menu', key: 'menu' },
  { to: '/tables', key: 'tables' },
  { to: '/reservations', key: 'reservations' },
  { to: '/inventory', key: 'inventory' },
  { to: '/billing', key: 'billing' },
  { to: '/staff', key: 'staff' },
  { to: '/crm', key: 'crm' },
  { to: '/reports', key: 'reports' },
];

export default function Layout() {
  const dispatch = useDispatch<AppDispatch>();
  const logout = () => dispatch(logoutAction());
  const navigate = useNavigate();
  const dark = useSelector((s: RootState) => s.theme.dark);
  const lang = useSelector((s: RootState) => s.lang.lang);
  const toggle = () => dispatch(toggleTheme());
  const setLang = (l: string) => dispatch(setLangAction(l));

  return (
    <div className="flex min-h-screen bg-gray-100 dark:bg-gray-900">
      <aside className="w-56 bg-orange-700 text-white p-4 space-y-1">
        <h2 className="text-xl font-bold mb-4">Restaurant</h2>
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} className={({ isActive }) => `block px-3 py-2 rounded ${isActive ? 'bg-orange-900' : 'hover:bg-orange-600'}`}>
            {t(n.key)}
          </NavLink>
        ))}
        <select value={lang} onChange={(e) => setLang(e.target.value)} className="mt-2 w-full px-3 py-2 rounded text-black">
          <option value="es">ES</option>
          <option value="en">EN</option>
        </select>
        <button onClick={toggle} className="mt-2 w-full text-left px-3 py-2 rounded hover:bg-orange-600">
          {dark ? 'Light mode' : 'Dark mode'}
        </button>
        <button onClick={() => { logout(); navigate('/login'); }} className="mt-2 w-full text-left px-3 py-2 rounded hover:bg-orange-600">
          {t('logout')}
        </button>
      </aside>
      <main className="flex-1 p-6 overflow-auto text-gray-900 dark:text-gray-100">
        <Outlet />
      </main>
    </div>
  );
}
