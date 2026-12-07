import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { useToast } from '../lib/toast';
import TextInput from '../components/TextInput';

type Tab = 'restaurant-id' | 'email' | 'password';

const TABS: { id: Tab; label: string; blurb: string }[] = [
  { id: 'restaurant-id', label: 'Restaurant ID', blurb: 'I forgot my Restaurant ID' },
  { id: 'email', label: 'Email', blurb: 'I forgot the email I sign in with' },
  { id: 'password', label: 'Password', blurb: 'I need to reset my password' },
];

export default function Forgot() {
  const [tab, setTab] = useState<Tab>('restaurant-id');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  // --- forgot restaurant id ---
  const [ridEmail, setRidEmail] = useState('');
  const [restaurants, setRestaurants] = useState<{ id: string; name: string }[] | null>(null);

  // --- forgot email ---
  const [emRestaurantId, setEmRestaurantId] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [emails, setEmails] = useState<string[] | null>(null);

  // --- forgot password ---
  const [pwRestaurantId, setPwRestaurantId] = useState('');
  const [pwEmail, setPwEmail] = useState('');
  /** The code as issued by the API — displayed verbatim, never edited. */
  const [issuedToken, setIssuedToken] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [tokenInfo, setTokenInfo] = useState<{ expiresInMinutes: number } | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetDone, setResetDone] = useState(false);

  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch {
      toast.error('Copy failed', 'Select the text and copy it manually.');
    }
  };

  const run = async (fn: () => Promise<void>) => {
    setError('');
    setLoading(true);
    try {
      await fn();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const findRestaurants = async (e: React.FormEvent) => {
    e.preventDefault();
    await run(async () => {
      const res = await api.post('/auth/forgot/restaurant-id', { email: ridEmail.trim() });
      setRestaurants(res.data.restaurants);
    });
  };

  const findEmails = async (e: React.FormEvent) => {
    e.preventDefault();
    await run(async () => {
      const res = await api.post('/auth/forgot/email', {
        restaurantId: emRestaurantId.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      });
      setEmails(res.data.emails);
    });
  };

  const requestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    await run(async () => {
      const res = await api.post('/auth/forgot/password', {
        restaurantId: pwRestaurantId.trim(),
        email: pwEmail.trim(),
      });
      setIssuedToken(res.data.token);
      setTokenInput(res.data.token);
      setTokenInfo({ expiresInMinutes: res.data.expiresInMinutes });
    });
  };

  const doReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    await run(async () => {
      await api.post('/auth/reset-password', {
        restaurantId: pwRestaurantId.trim(),
        email: pwEmail.trim(),
        token: tokenInput.trim(),
        newPassword,
      });
      setResetDone(true);
      toast.success('Password updated', 'You can sign in with your new password.');
    });
  };

  const inputRow = 'grid grid-cols-1 sm:grid-cols-2 gap-4';

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-br from-indigo-100 via-amber-50 to-indigo-200 dark:from-gray-950 dark:via-slate-900 dark:to-indigo-950 py-10">
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-indigo-400/40 dark:bg-indigo-500/25 rounded-full blur-3xl animate-float pointer-events-none" />
      <div className="absolute -bottom-32 -right-24 w-96 h-96 bg-fuchsia-400/30 dark:bg-fuchsia-500/20 rounded-full blur-3xl animate-float-delayed pointer-events-none" />
      <div className="absolute top-1/3 right-1/4 w-64 h-64 bg-sky-400/25 dark:bg-sky-500/15 rounded-full blur-3xl animate-glow-breathe pointer-events-none" />

      <div className="relative w-full max-w-md px-6 animate-slide-up">
        <div className="text-center mb-8">
          <img
            src="/logo.svg"
            alt="logo"
            className="w-20 h-20 mx-auto mb-3 animate-float drop-shadow-xl"
          />
          <h1 className="text-4xl font-extrabold tracking-tight gradient-text">Account recovery</h1>
          <p className="text-gray-500 dark:text-slate-400 mt-2">
            Recover your Restaurant ID, email or password
          </p>
        </div>

        <div className="glass-strong p-6 space-y-5">
          <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-white/50 dark:bg-slate-900/60 border border-white/60 dark:border-slate-800">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setError('');
                }}
                className={`text-xs sm:text-sm font-semibold py-2 px-2 rounded-xl transition ${
                  tab === t.id
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-gray-500 dark:text-slate-400 hover:text-indigo-500'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <p className="text-xs text-gray-400 dark:text-slate-500 -mt-1">
            {TABS.find((t) => t.id === tab)?.blurb}
          </p>

          {error && (
            <div className="bg-red-50/90 text-red-600 dark:bg-red-950/60 dark:text-red-400 text-sm p-3 rounded-xl animate-pop backdrop-blur">
              {error}
            </div>
          )}

          {/* ---------------- forgot restaurant id ---------------- */}
          {tab === 'restaurant-id' && (
            <form onSubmit={findRestaurants} className="space-y-4">
              <TextInput
                icon="mail"
                className="input w-full"
                type="email"
                placeholder="Email"
                value={ridEmail}
                onChange={(e) => setRidEmail(e.target.value)}
                required
              />
              <button disabled={loading} className="btn-primary w-full disabled:opacity-50">
                {loading ? 'Looking up…' : 'Find my Restaurant ID'}
              </button>

              {restaurants && (
                <div className="space-y-2">
                  {restaurants.length === 0 && (
                    <p className="text-sm text-gray-500 dark:text-slate-400">
                      No restaurant found for that email. Check the address or contact your manager.
                    </p>
                  )}
                  {restaurants.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/60 dark:bg-slate-900/60 border border-white/60 dark:border-slate-800"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate">
                          {r.name}
                        </p>
                        <p className="text-xs text-gray-400 dark:text-slate-500 truncate">{r.id}</p>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          className="btn-secondary text-xs"
                          onClick={() => copy(r.id, 'Restaurant ID')}
                        >
                          Copy
                        </button>
                        <button
                          type="button"
                          className="btn-primary text-xs"
                          onClick={() => {
                            sessionStorage.setItem('recover:restaurantId', r.id);
                            navigate('/login');
                          }}
                        >
                          Use
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </form>
          )}

          {/* ---------------- forgot email ---------------- */}
          {tab === 'email' && (
            <form onSubmit={findEmails} className="space-y-4">
              <TextInput
                icon="store"
                className="input w-full"
                placeholder="Restaurant ID"
                value={emRestaurantId}
                onChange={(e) => setEmRestaurantId(e.target.value)}
                required
              />
              <div className={inputRow}>
                <TextInput
                  icon="user"
                  className="input w-full"
                  placeholder="First Name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                />
                <TextInput
                  icon="user"
                  className="input w-full"
                  placeholder="Last Name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                />
              </div>
              <button disabled={loading} className="btn-primary w-full disabled:opacity-50">
                {loading ? 'Searching…' : 'Find my email'}
              </button>

              {emails && (
                <div className="space-y-2">
                  {emails.length === 0 && (
                    <p className="text-sm text-gray-500 dark:text-slate-400">
                      No account matches that name in this restaurant.
                    </p>
                  )}
                  {emails.map((em) => (
                    <div
                      key={em}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/60 dark:bg-slate-900/60 border border-white/60 dark:border-slate-800"
                    >
                      <span className="text-sm text-slate-700 dark:text-slate-200 truncate">
                        {em}
                      </span>
                      <button
                        type="button"
                        className="btn-secondary text-xs shrink-0"
                        onClick={() => copy(em, 'Email')}
                      >
                        Copy
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </form>
          )}

          {/* ---------------- forgot password ---------------- */}
          {tab === 'password' && (
            <div className="space-y-4">
              {resetDone ? (
                <div className="space-y-4 text-center">
                  <div className="text-3xl">🎉</div>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Your password has been updated.
                  </p>
                  <button className="btn-primary w-full" onClick={() => navigate('/login')}>
                    Back to Sign In
                  </button>
                </div>
              ) : !tokenInfo ? (
                <form onSubmit={requestCode} className="space-y-4">
                  <TextInput
                    icon="store"
                    className="input w-full"
                    placeholder="Restaurant ID"
                    value={pwRestaurantId}
                    onChange={(e) => setPwRestaurantId(e.target.value)}
                    required
                  />
                  <TextInput
                    icon="mail"
                    className="input w-full"
                    type="email"
                    placeholder="Email"
                    value={pwEmail}
                    onChange={(e) => setPwEmail(e.target.value)}
                    required
                  />
                  <button disabled={loading} className="btn-primary w-full disabled:opacity-50">
                    {loading ? 'Requesting…' : 'Send reset code'}
                  </button>
                </form>
              ) : (
                <form onSubmit={doReset} className="space-y-4">
                  <div className="p-3 rounded-xl bg-amber-50/90 dark:bg-amber-950/50 border border-amber-300/70 dark:border-amber-800">
                    <p className="text-xs font-semibold text-amber-700 dark:text-amber-300 mb-1">
                      ⚠️ No email/SMS provider is configured, so your one-time reset code is shown
                      here.
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <code className="flex-1 min-w-0 text-[11px] font-mono break-all text-slate-700 dark:text-slate-200">
                        {issuedToken}
                      </code>
                      <button
                        type="button"
                        className="btn-secondary text-xs shrink-0"
                        onClick={() => copy(issuedToken, 'Reset code')}
                      >
                        Copy
                      </button>
                    </div>
                    <p className="text-[11px] text-amber-700/80 dark:text-amber-400/80 mt-1">
                      Expires in {tokenInfo.expiresInMinutes} minutes.
                    </p>
                  </div>

                  <TextInput
                    placeholder="Paste reset code"
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value)}
                    required
                  />
                  <div className={inputRow}>
                    <TextInput
                      icon="lock"
                      togglePassword
                      type="password"
                      placeholder="New Password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      autoComplete="new-password"
                      minLength={6}
                      required
                    />
                    <TextInput
                      icon="lock"
                      togglePassword
                      type="password"
                      placeholder="Confirm Password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      autoComplete="new-password"
                      minLength={6}
                      required
                    />
                  </div>
                  <button disabled={loading} className="btn-primary w-full disabled:opacity-50">
                    {loading ? 'Updating…' : 'Update password'}
                  </button>
                </form>
              )}
            </div>
          )}

          <p className="text-xs text-gray-400 dark:text-slate-500 text-center">
            Remembered it?{' '}
            <Link to="/login" className="text-indigo-500 hover:underline">
              Back to Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
