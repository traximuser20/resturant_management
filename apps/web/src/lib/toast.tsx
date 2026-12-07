import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

type ToastKind = 'success' | 'error' | 'info';
interface Toast {
  id: number;
  kind: ToastKind;
  title: string;
  desc?: string;
}

const ToastCtx = createContext<{ push: (t: Omit<Toast, 'id'>) => void }>({ push: () => {} });

export function useToast() {
  const { push } = useContext(ToastCtx);
  return {
    success: (title: string, desc?: string) => push({ kind: 'success', title, desc }),
    error: (title: string, desc?: string) => push({ kind: 'error', title, desc }),
    info: (title: string, desc?: string) => push({ kind: 'info', title, desc }),
  };
}

const ICONS: Record<ToastKind, string> = { success: '✅', error: '⚠️', info: 'ℹ️' };
const RINGS: Record<ToastKind, string> = {
  success: 'border-emerald-300 dark:border-emerald-700',
  error: 'border-red-300 dark:border-red-700',
  info: 'border-indigo-300 dark:border-indigo-700',
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const push = useCallback((t: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { ...t, id }]);
    setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 3500);
  }, []);

  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 min-w-[260px] max-w-sm px-4 py-3 rounded-2xl bg-white/85 dark:bg-slate-800/85 backdrop-blur-xl border ${RINGS[t.kind]} shadow-xl animate-pop`}
            role="status"
          >
            <span className="text-lg leading-none">{ICONS[t.kind]}</span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{t.title}</p>
              {t.desc && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.desc}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
