import {
  useState,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';

type IconName = 'mail' | 'user' | 'lock' | 'store';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  icon?: IconName;
  togglePassword?: boolean;
  type?: string;
};

/* --------------------------------
 * Base SVG wrapper
 * -------------------------------- */

function SvgIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="block h-5 w-5 shrink-0"
    >
      {children}
    </svg>
  );
}

/* --------------------------------
 * Mail
 * -------------------------------- */

function MailIcon() {
  return (
    <SvgIcon>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </SvgIcon>
  );
}

/* --------------------------------
 * User
 * -------------------------------- */

function UserIcon() {
  return (
    <SvgIcon>
      <circle cx="12" cy="8" r="4" />
      <path d="M5 21a7 7 0 0 1 14 0" />
    </SvgIcon>
  );
}

/* --------------------------------
 * Lock
 * -------------------------------- */

function LockIcon() {
  return (
    <SvgIcon>
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </SvgIcon>
  );
}

/* --------------------------------
 * Store
 * -------------------------------- */

function StoreIcon() {
  return (
    <SvgIcon>
      <path d="M4 10v10h16V10" />
      <path d="M3 10l2-6h14l2 6" />
      <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
      <path d="M9 20v-6h6v6" />
    </SvgIcon>
  );
}

/* --------------------------------
 * Dynamic input icon
 * -------------------------------- */

function Icon({ name }: { name: IconName }) {
  switch (name) {
    case 'mail':
      return <MailIcon />;

    case 'user':
      return <UserIcon />;

    case 'lock':
      return <LockIcon />;

    case 'store':
      return <StoreIcon />;

    default:
      return null;
  }
}

/* --------------------------------
 * Eye / Eye Off
 * -------------------------------- */

function Eye({ off }: { off: boolean }) {
  if (off) {
    return (
      <SvgIcon>
        {/* Eye outline */}
        <path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" />

        {/* Pupil */}
      <circle cx="12" cy="12" r="3" />

        {/* Slash */}
        <path d="M3 3l18 18" />
      </SvgIcon>
    );
  }

  return (
    <SvgIcon>
      {/* Eye */}
      <path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" />

      {/* Pupil */}
      <circle cx="12" cy="12" r="3" />
    </SvgIcon>
  );
}

/* --------------------------------
 * Text Input
 * -------------------------------- */

export default function TextInput({
  icon,
  type = 'text',
  className = '',
  togglePassword = true,
  ...rest
}: Props) {
  const [show, setShow] = useState(false);

  const isPassword = type === 'password';

  const inputType = isPassword
    ? show
      ? 'text'
      : 'password'
    : type;

  const inputClassName = [
    'input',
    'w-full',
    icon ? 'pl-10' : '',
    isPassword && togglePassword ? 'pr-10' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="relative w-full">
      {/* Left icon */}
      {icon && (
        <span
          className="
            pointer-events-none
            absolute
            left-3
            top-1/2
            z-10
            flex
            -translate-y-1/2
            items-center
            justify-center
            text-gray-700
            dark:text-gray-300
          "
        >
          <Icon name={icon} />
        </span>
      )}

      {/* Input */}
      <input
        {...rest}
        type={inputType}
        className={inputClassName}
      />

      {/* Password toggle */}
      {isPassword && togglePassword && (
        <button
          type="button"
          onClick={() => setShow((current) => !current)}
          className="
            absolute
            right-3
            top-1/2
            z-10
            flex
            -translate-y-1/2
            items-center
            justify-center
            text-gray-700
            transition-colors
            hover:text-gray-500
            dark:text-gray-300
            dark:hover:text-gray-100
          "
          aria-label={show ? 'Hide password' : 'Show password'}
          aria-pressed={show}
        >
          <Eye off={!show} />
        </button>
      )}
    </div>
  );
}
