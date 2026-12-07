import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logout as logoutAction } from '../store/authSlice';
import { toggle as toggleTheme } from '../store/themeSlice';
import { setLang as setLangAction } from '../store/langSlice';
import { t } from '../lib/i18n';
import type { RootState, AppDispatch } from '../store';
import TopBar from './TopBar';

const nav: {
  to: string;
  key: string;
  icon: string;
  color: string;
  adminOnly?: boolean;
}[] = [
  { to: '/dashboard', key: 'dashboard', icon: '📊', color: 'from-indigo-400 to-indigo-600' },
  { to: '/orders', key: 'orders', icon: '🧾', color: 'from-sky-400 to-sky-600' },
  { to: '/kds', key: 'kds', icon: '👨‍🍳', color: 'from-amber-400 to-amber-600' },
  { to: '/menu', key: 'menu', icon: '🍽️', color: 'from-rose-400 to-rose-600' },
  { to: '/tables', key: 'tables', icon: '🪑', color: 'from-teal-400 to-teal-600' },
  { to: '/reservations', key: 'reservations', icon: '📅', color: 'from-violet-400 to-violet-600' },
  { to: '/inventory', key: 'inventory', icon: '📦', color: 'from-emerald-400 to-emerald-600' },
  { to: '/billing', key: 'billing', icon: '💳', color: 'from-cyan-400 to-cyan-600' },
  { to: '/staff', key: 'staff', icon: '👥', color: 'from-pink-400 to-pink-600' },
  { to: '/crm', key: 'crm', icon: '❤️', color: 'from-red-400 to-red-600' },
  { to: '/reports', key: 'reports', icon: '📈', color: 'from-fuchsia-400 to-fuchsia-600' },
  {
    to: '/audit',
    key: 'audit',
    icon: '🛡️',
    color: 'from-slate-400 to-slate-600',
    adminOnly: true,
  },
];

export default function Layout() {
  const dispatch = useDispatch<AppDispatch>();
  const logout = () => dispatch(logoutAction());
  const navigate = useNavigate();
  const dark = useSelector((s: RootState) => s.theme.dark);
  const lang = useSelector((s: RootState) => s.lang.lang);
  const user = useSelector((s: RootState) => s.auth.user);
  const toggle = () => dispatch(toggleTheme());
  const setLang = (l: string) => dispatch(setLangAction(l));

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/40 to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <aside className="relative w-72 shrink-0 bg-slate-900/70 dark:bg-slate-950/70 text-white shadow-2xl overflow-hidden border-r border-white/10">
        {/* decorative aurora blobs — filter lives on the static inner layer so the
            animated wrapper only composites transform/opacity (GPU-friendly) */}
        <div className="absolute -top-20 -left-20 w-60 h-60 pointer-events-none animate-float">
          <div className="absolute inset-0 rounded-full bg-indigo-500/40 blur-3xl" />
        </div>
        <div className="absolute bottom-0 -right-20 w-60 h-60 pointer-events-none animate-float-delayed">
          <div className="absolute inset-0 rounded-full bg-fuchsia-500/30 blur-3xl" />
        </div>
        <div className="absolute top-1/2 left-1/2 w-40 h-40 pointer-events-none animate-glow-breathe">
          <div className="absolute inset-0 rounded-full bg-sky-500/20 blur-3xl" />
        </div>

        <div className="relative p-6 space-y-6">
          {/* logo */}
          <div className="flex items-center gap-3">
            <div className="relative animate-float">
              <div className="absolute inset-0 bg-indigo-400 rounded-2xl opacity-60 blur-xl" />
              <img src="/logo.svg" alt="logo" className="relative w-12 h-12 drop-shadow-lg" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-white via-indigo-200 to-fuchsia-200 bg-clip-text text-transparent">
                Resto
              </h2>
              <p className="text-[11px] text-indigo-300/80 tracking-widest uppercase">Management</p>
            </div>
          </div>

          {/* user chip */}
          {user && (
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/5 border border-white/10">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-400 to-fuchsia-500 flex items-center justify-center font-bold shadow-lg">
                {user.firstName?.[0]}
                {user.lastName?.[0]}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">
                  {user.firstName} {user.lastName}
                </p>
                <p className="text-[11px] text-indigo-300/80 truncate">{user.role}</p>
              </div>
            </div>
          )}

          {/* nav */}
          <nav className="space-y-1">
            {nav
              .filter((n) => !n.adminOnly || user?.role === 'ADMIN')
              .map((n, i) => (
              <NavLink
                key={n.to}
                to={n.to}
                style={{ animationDelay: `${i * 40}ms` }}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-300 animate-slide-in
                   ${
                     isActive
                       ? 'bg-gradient-to-r from-indigo-500/30 to-fuchsia-500/20 shadow-lg shadow-indigo-500/25 text-white border border-white/15'
                       : 'text-indigo-100/80 hover:bg-white/10 hover:text-white hover:translate-x-1 border border-transparent'
                   }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full bg-gradient-to-b from-indigo-400 to-fuchsia-400 shadow-lg shadow-indigo-400/50" />
                    )}
                    <span
                      className={`w-8 h-8 rounded-lg bg-gradient-to-br ${n.color} flex items-center justify-center text-sm shadow-md group-hover:scale-110 transition-transform`}
                    >
                      {n.icon}
                    </span>
                    <span className="text-sm font-medium">{t(n.key)}</span>
                    {isActive && (
                      <span className="ml-auto w-1.5 h-1.5 rounded-full bg-indigo-300 animate-pulse-soft" />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* footer controls */}
          <div className="pt-4 space-y-2 border-t border-white/10">
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-slate-800 dark:text-slate-100 bg-white/90 dark:bg-slate-700/80 backdrop-blur"
            >
              <option value="es">🇪🇸 Español</option>
              <option value="en">🇬🇧 English</option>
            </select>
            <div className="flex gap-2">
              <button
                onClick={toggle}
                className="flex-1 text-left px-3 py-2 rounded-xl hover:bg-white/10 transition text-sm"
              >
                {dark ? '☀️ Light' : '🌙 Dark'}
              </button>
              <button
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="flex-1 text-left px-3 py-2 rounded-xl hover:bg-white/10 transition text-sm"
              >
                🚪 {t('logout')}
              </button>
            </div>
          </div>
        </div>
      </aside>
      <main className="flex-1 p-8 overflow-auto animate-fade-in [scrollbar-gutter:stable]">
        <TopBar />
        <Outlet />
      </main>
    </div>
  );
}
