import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logout as logoutAction } from '../store/authSlice';
import { toggle as toggleTheme } from '../store/themeSlice';
import { setLang as setLangAction } from '../store/langSlice';
import { t } from '../lib/i18n';
import type { RootState, AppDispatch } from '../store';

const nav = [
  { to: '/dashboard', key: 'dashboard', icon: '📊' },
  { to: '/orders', key: 'orders', icon: '🧾' },
  { to: '/kds', key: 'kds', icon: '👨‍🍳' },
  { to: '/menu', key: 'menu', icon: '🍽️' },
  { to: '/tables', key: 'tables', icon: '🪑' },
  { to: '/reservations', key: 'reservations', icon: '📅' },
  { to: '/inventory', key: 'inventory', icon: '📦' },
  { to: '/billing', key: 'billing', icon: '💳' },
  { to: '/staff', key: 'staff', icon: '👥' },
  { to: '/crm', key: 'crm', icon: '❤️' },
  { to: '/reports', key: 'reports', icon: '📈' },
];

export default function Layout() {
  const dispatch = useDispatch<AppDispatch>();
  const logout = () => dispatch(logoutAction());
  const navigate = useNavigate();
  const dark = useSelector((s: RootState) => s.theme.dark);
  const lang = useSelector((s: RootState) => s.lang.lang);
  const toggle = () => dispatch(toggleTheme());
  const setLang = (l: string) => dispatch(setLangAction(l));
  const user = useSelector((s: RootState) => s.auth.user);

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-indigo-50 via-white to-amber-50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">
      <aside className="w-64 bg-gradient-to-b from-indigo-600 to-indigo-800 text-white p-5 space-y-1 shadow-xl">
        <div className="mb-6 flex items-center gap-3">
          <img src="/logo.svg" alt="logo" className="w-10 h-10" />
          <div>
            <h2 className="text-xl font-bold tracking-tight">Resto</h2>
            <p className="text-xs text-indigo-200 mt-0.5">Management</p>
          </div>
        </div>
        {user && <p className="text-xs text-indigo-200 mb-4">Hi, {user.firstName}</p>}
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-xl transition ${isActive ? 'bg-white/20 shadow' : 'hover:bg-white/10'}`}>
            <span>{n.icon}</span>
            <span className="text-sm font-medium">{t(n.key)}</span>
          </NavLink>
        ))}
        <div className="pt-4 space-y-2">
          <select value={lang} onChange={(e) => setLang(e.target.value)} className="w-full px-3 py-2 rounded-xl text-gray-800 dark:text-slate-100 bg-white/90 dark:bg-slate-700">
            <option value="es">🇪🇸 Español</option>
            <option value="en">🇬🇧 English</option>
          </select>
          <button onClick={toggle} className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/10 transition">
            {dark ? '☀️ Light mode' : '🌙 Dark mode'}
          </button>
          <button onClick={() => { logout(); navigate('/login'); }} className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/10 transition">
            🚪 {t('logout')}
          </button>
        </div>
      </aside>
      <main className="flex-1 p-8 overflow-auto animate-fade-in">
        <Outlet />
      </main>
    </div>
  );
}
