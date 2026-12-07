import { useState, type InputHTMLAttributes, type ReactElement } from 'react';

type IconName = 'mail' | 'user' | 'lock' | 'store';
type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  icon?: IconName;
  togglePassword?: boolean;
  type?: string;
};

const PATHS: Record<IconName, ReactElement> = {
  mail: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-10 6L2 7" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" />
    </>
  ),
  lock: (
    <>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </>
  ),
  store: (
    <>
      <path d="M3 21V9l9-6 9 6v12" />
      <path d="M7 21v-6h10v6" />
      <path d="M9 21v-6h6v6" />
    </>
  ),
};

function Icon({ name }: { name: IconName }) {
  return (
    <svg
      className="w-4 h-4 shrink-0 text-slate-400 dark:text-slate-300"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}

function Eye({ off }: { off: boolean }) {
  return (
    <svg
      className="w-4 h-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {off ? (
        <>
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c7 0 11-8 11-8a18.45 18.45 0 0 0-2.16-3.19M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 0-2.16-3.19m-2.72-1.07a3 3 0 1 1-4.24-4.24" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </>
      ) : (
        <>
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  );
}

export default function TextInput({ icon, type, className, ...rest }: Props) {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword ? (show ? 'text' : 'password') : (type ?? 'text');
  const cls = `input w-full ${icon ? 'pl-9' : ''} ${className ?? ''}`.trim();
  return (
    <div className="relative">
      {icon && (
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-300">
          <Icon name={icon} />
        </span>
      )}
      <input {...rest} type={inputType} className={cls} />
      {isPassword && (
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-300 hover:text-slate-600 dark:hover:text-slate-200"
          aria-label={show ? 'Hide password' : 'Show password'}
          aria-pressed={show}
        >
          <Eye off={!show} />
        </button>
      )}
    </div>
  );
}
