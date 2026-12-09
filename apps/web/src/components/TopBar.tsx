import { useLocation, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import { toggle as toggleTheme } from '../store/themeSlice';
import { logout as logoutAction } from '../store/authSlice';
import { t } from '../lib/i18n';
import type { RootState, AppDispatch } from '../store';
import { useState, useRef, useEffect } from 'react';

const TITLES: Record<string, string> = {
  dashboard: 'dashboard',
  orders: 'orders',
  kds: 'kds',
  menu: 'menu',
  tables: 'tables',
  reservations: 'reservations',
  inventory: 'inventory',
  billing: 'billing',
  staff: 'staff',
  crm: 'crm',
  reports: 'reports',
  profile: 'profile',
};

interface AppNotification {
  id: string;
  restaurantId?: string;
  userId?: string | null;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

const NOTIFICATION_ROUTES: Record<string, string> = {
  'order-status': '/kds',
  'reservation-confirmed': '/reservations',
  'low-stock': '/inventory',
};

const NOTIFICATION_ICONS: Record<string, string> = {
  'order-status': '👨‍🍳',
  'reservation-confirmed': '📅',
  'low-stock': '📦',
};

export default function TopBar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const dark = useSelector((s: RootState) => s.theme.dark);
  const user = useSelector((s: RootState) => s.auth.user);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [query, setQuery] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLDivElement>(null);

  const seg = pathname.split('/').filter(Boolean).pop() || 'dashboard';
  const title = t(TITLES[seg] || seg);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) setBellOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const go = (path: string) => {
    navigate(path);
    setMenuOpen(false);
    setBellOpen(false);
  };

  const { data: notifications = [], isLoading: notificationsLoading } = useQuery<AppNotification[]>(
    {
      queryKey: ['notifications', user?.id],
      queryFn: async () => (await api.get<AppNotification[]>('/notifications')).data,
      enabled: !!user?.id,
    },
  );
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  // Click → mark read, then route the user to the relevant screen for the event.
  const openNotification = async (n: AppNotification) => {
    setBellOpen(false);
    try {
      await api.patch(`/notifications/${n.id}/read`, {});
    } catch {
      // best-effort read-sync; navigation proceeds regardless
    }
    navigate(NOTIFICATION_ROUTES[n.type] || '/dashboard');
  };

  const searchResults = query.trim()
    ? Object.entries(TITLES).filter(([, k]) => t(k).toLowerCase().includes(query.toLowerCase()))
    : [];

  return (
    <header className="sticky top-0 z-40 -mx-8 -mt-8 mb-12 px-8 py-4 bg-white/60 dark:bg-slate-900/60 backdrop-blur-xl border-b border-white/50 dark:border-slate-800/60 shadow-[0_8px_32px_-16px_rgba(15,23,42,0.18)] animate-fade-in">
      <div className="flex items-center gap-4">
        {/* breadcrumb */}
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-slate-400 dark:text-slate-400">
            <span>Resto</span>
            <span>/</span>
            <span className="text-indigo-500 dark:text-indigo-400">{title}</span>
          </div>
          <h1 className="text-lg font-bold truncate text-slate-800 dark:text-slate-100">
            <span className="bg-gradient-to-r from-slate-800 via-indigo-700 to-indigo-500 dark:from-slate-100 dark:via-indigo-300 dark:to-fuchsia-300 bg-clip-text text-transparent">
              {title}
            </span>
          </h1>
        </div>

        <div className="flex-1" />

        {/* search */}
        <div className="relative hidden md:block">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages…"
            className="input w-56 pl-9 text-sm"
          />
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">⌕</span>
          {searchResults.length > 0 && (
            <div className="absolute mt-2 w-full card-elevated p-1.5 space-y-1 animate-fade-in">
              {searchResults.map(([path, key]) => (
                <button
                  key={path}
                  onClick={() => {
                    go('/' + path);
                    setQuery('');
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-sm hover:bg-indigo-50 dark:hover:bg-slate-700 transition"
                >
                  {t(key)}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* notifications */}
        <div className="relative" ref={bellRef}>
          <button
            onClick={() => setBellOpen((v) => !v)}
            className="relative w-10 h-10 rounded-xl bg-white/70 dark:bg-slate-800/70 backdrop-blur border border-slate-200/70 dark:border-slate-700/70 hover:bg-white dark:hover:bg-slate-700 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 flex items-center justify-center text-lg"
          >
            🔔
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center font-bold animate-pulse-soft">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
          {bellOpen && (
            <div className="absolute right-0 mt-2 w-80 card-elevated p-3 animate-fade-in">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-1">
                Notifications
              </p>
              {notificationsLoading ? (
                <p className="text-sm text-slate-400 p-2">Loading…</p>
              ) : notifications.length === 0 ? (
                <p className="text-sm text-slate-400 p-2">No notifications yet.</p>
              ) : (
                <div className="space-y-1 max-h-80 overflow-y-auto">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => void openNotification(n)}
                      className="w-full text-left flex gap-2.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/50 transition cursor-pointer"
                    >
                      <span className="text-lg">{NOTIFICATION_ICONS[n.type] || '🔔'}</span>
                      <div className="min-w-0">
                        <p
                          className={
                            'text-sm ' +
                            (!n.isRead
                              ? 'text-slate-700 dark:text-slate-200 font-semibold'
                              : 'text-slate-500 dark:text-slate-400')
                          }
                        >
                          {n.title}
                        </p>
                        {n.body && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {n.body}
                          </p>
                        )}
                        <p className="text-[11px] text-slate-400">
                          {new Date(n.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* theme toggle */}
        <button
          onClick={() => dispatch(toggleTheme())}
          className="w-10 h-10 rounded-xl bg-white/70 dark:bg-slate-800/70 backdrop-blur border border-slate-200/70 dark:border-slate-700/70 hover:bg-white dark:hover:bg-slate-700 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 flex items-center justify-center text-lg"
          title={dark ? 'Light mode' : 'Dark mode'}
        >
          <span className="inline-block transition-transform duration-500 hover:rotate-45">
            {dark ? '☀️' : '🌙'}
          </span>
        </button>

        {/* user menu */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 pl-1 pr-3 py-1 rounded-xl bg-white/70 dark:bg-slate-800/70 backdrop-blur border border-slate-200/70 dark:border-slate-700/70 hover:bg-white dark:hover:bg-slate-700 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white flex items-center justify-center text-xs font-bold shadow">
              {user?.firstName?.[0]}
              {user?.lastName?.[0]}
            </div>
            <span className="hidden sm:block text-sm font-medium text-slate-700 dark:text-slate-200">
              {user?.firstName}
            </span>
            <span className="text-slate-400 text-xs">▾</span>
          </button>
          {menuOpen && (
            <div className="absolute right-0 mt-2 w-52 card-elevated p-2 space-y-1 animate-fade-in">
              <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-700 mb-1">
                <p className="text-sm font-semibold">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-[11px] text-slate-400">{user?.role}</p>
              </div>
              <button
                onClick={() => go('/profile')}
                className="w-full text-left px-3 py-2 rounded-xl text-sm hover:bg-indigo-50 dark:hover:bg-slate-700 transition"
              >
                👤 {t('profile')}
              </button>
              <button
                onClick={() => go('/reports')}
                className="w-full text-left px-3 py-2 rounded-xl text-sm hover:bg-indigo-50 dark:hover:bg-slate-700 transition"
              >
                📈 {t('reports')}
              </button>
              <button
                onClick={() => go('/staff')}
                className="w-full text-left px-3 py-2 rounded-xl text-sm hover:bg-indigo-50 dark:hover:bg-slate-700 transition"
              >
                👥 {t('staff')}
              </button>
              <button
                onClick={() => {
                  dispatch(logoutAction());
                  navigate('/login');
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition"
              >
                🚪 {t('logout')}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
