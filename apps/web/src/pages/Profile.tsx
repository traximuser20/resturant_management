import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { useToast } from '../lib/toast';
import TextInput from '../components/TextInput';

export default function Profile() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [restaurantId, setRestaurantId] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [pwCurrent, setPwCurrent] = useState('');
  const [pwNew, setPwNew] = useState('');
  const [pwConfirm, setPwConfirm] = useState('');
  const [pwOld, setPwOld] = useState('');
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [verifyValue, setVerifyValue] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    let cancelled = false;
    api
      .get('/users/me')
      .then((res) => {
        if (cancelled) return;
        const p = res.data;
        setFirstName(p.firstName || '');
        setLastName(p.lastName || '');
        setEmail(p.email || '');
        setRestaurantId(p.restaurantId || '');
        setAvatarUrl(p.avatarUrl || '');
      })
      .catch((err: any) => {
        if (cancelled) return;
        setError(err?.response?.data?.message || 'Could not load profile');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setAvatarUrl(String(reader.result));
    reader.readAsDataURL(f);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const hasPw = Boolean(pwCurrent || pwNew || pwConfirm);

    // Password fields filled -> password update path (single "Save Changes" button).
    if (hasPw) {
      setError('');
      if (pwNew.length < 6) {
        setError('New password must be at least 6 characters.');
        return;
      }
      if (pwNew !== pwConfirm) {
        setError('New passwords do not match.');
        return;
      }
      const old = pwCurrent;
      setPwOld(old);
      setSaving(true);
      try {
        const res = await api.patch('/users/me/password', {
          currentPassword: old,
          newPassword: pwNew,
        });
        if (res.data?.ok) {
          // Password already updated server-side -> ask for verification via popup.
          setVerifyOpen(true);
          setVerifyValue('');
          setVerifyError('');
        } else {
          setError('Password update failed');
        }
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Password update failed');
      } finally {
        setSaving(false);
      }
      return;
    }

    // No password fields -> plain profile save.
    setSaving(true);
    try {
      const res = await api.patch('/users/me', {
        firstName,
        lastName,
        email,
        restaurantId,
        avatarUrl,
      });
      const user = res.data;
      void user;
      toast.success('Profile updated', 'Your changes were saved.');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Profile update failed');
    } finally {
      setSaving(false);
    }
  };

  const submitVerify = async () => {
    if (verifyValue !== pwNew) {
      // Verify mismatch -> keep the old password.
      setVerifyError('Incorrect password — the old password remains in use.');
      try {
        await api.patch('/users/me/password', { currentPassword: pwNew, newPassword: pwOld });
      } catch {
        /* keep old password */
      }
      setVerifyOpen(false);
      setVerifyValue('');
      return;
    }
    setVerifyOpen(false);
    setVerifyValue('');
    toast.success('Password updated', 'Your new password is active immediately.');
    setPwCurrent('');
    setPwNew('');
    setPwConfirm('');
    setPwOld('');
  };

  const initials = `${firstName?.[0] || '?'}${lastName?.[0] || '?'}`;
  const fullName = `${firstName || ''} ${lastName || ''}`.trim() || 'Staff member';
  const displayAvatar = avatarUrl || '';

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-br from-indigo-100 via-amber-50 to-indigo-200 dark:from-gray-950 dark:via-slate-900 dark:to-indigo-950 py-10">
      {/* animated aurora blobs */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-indigo-400/40 dark:bg-indigo-500/25 rounded-full blur-3xl animate-float pointer-events-none" />
      <div className="absolute -bottom-32 -right-24 w-96 h-96 bg-fuchsia-400/30 dark:bg-fuchsia-500/20 rounded-full blur-3xl animate-float-delayed pointer-events-none" />
      <div className="absolute top-1/3 right-1/4 w-64 h-64 bg-sky-400/25 dark:bg-sky-500/15 rounded-full blur-3xl animate-glow-breathe pointer-events-none" />

      <div className="relative w-full max-w-5xl px-6 animate-slide-up">
        {error && (
          <div className="max-w-5xl mx-auto mb-4">
            <div className="bg-red-50/90 text-red-600 dark:bg-red-950/60 dark:text-red-400 text-sm p-3 rounded-xl animate-pop backdrop-blur">
              {error}
            </div>
          </div>
        )}
        <form
          onSubmit={save}
          className="grid lg:grid-cols-2 gap-0 rounded-3xl overflow-hidden glass-strong border border-white/60 dark:border-white/10"
        >
          <div className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-fuchsia-600 to-indigo-700 dark:from-indigo-700 dark:via-fuchsia-800 dark:to-indigo-900 px-8 py-10 sm:px-10 text-center">
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-sky-400/20 rounded-full blur-3xl pointer-events-none" />
            <div className="relative">
              <div className="relative mx-auto w-28 h-28">
                <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-indigo-400 via-fuchsia-500 to-sky-400 animate-glow-breathe" />
                <div className="relative w-full h-full rounded-full overflow-hidden bg-gradient-to-br from-indigo-500 to-fuchsia-500 flex items-center justify-center text-2xl font-bold text-white animate-float">
                  {displayAvatar ? (
                    <img src={displayAvatar} alt="avatar" className="w-full h-full object-cover" />
                  ) : (
                    <span>{initials}</span>
                  )}
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse-soft" />
                Active
              </span>
              <p className="mt-4 text-white/80 text-sm font-medium">Signed in as</p>
              <p className="text-white text-lg font-bold">{fullName}</p>
              <label className="mt-5 block">
                <div className="relative h-32 rounded-2xl border-2 border-dashed border-white/40 bg-white/10 hover:bg-white/20 transition flex flex-col items-center justify-center gap-2 cursor-pointer overflow-hidden">
                  <input
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    type="file"
                    accept="image/*"
                    onChange={onFile}
                  />
                  <span className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
                    <svg
                      className="w-4 h-4 text-white"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                      <circle cx="12" cy="13" r="4" />
                    </svg>
                  </span>
                  <span className="text-white text-xs font-semibold">Click to upload photo</span>
                  <span className="text-white/60 text-[11px]">PNG or JPG</span>
                </div>
              </label>
            </div>
          </div>

          <div className="p-8 sm:p-10 space-y-6 lg:border-l lg:border-white/10 dark:lg:border-white/10">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs font-medium text-gray-500 dark:text-slate-400">
                  First name
                </span>
                <TextInput
                  icon="user"
                  className="mt-1"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-gray-500 dark:text-slate-400">
                  Last name
                </span>
                <TextInput
                  icon="user"
                  className="mt-1"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                />
              </label>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-gray-500 dark:text-slate-400">Email</span>
              <TextInput
                icon="mail"
                className="mt-1"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-gray-500 dark:text-slate-400">
                Restaurant ID
              </span>
              <TextInput
                icon="store"
                className="mt-1"
                value={restaurantId}
                onChange={(e) => setRestaurantId(e.target.value)}
                required
              />
            </label>

            <div className="pt-6 rounded-2xl border border-white/60 dark:border-white/10 bg-white/40 dark:bg-white/5 p-6 space-y-4">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white">
                  <svg
                    className="w-3.5 h-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="3" y="11" width="18" height="11" rx="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>
                <p className="text-sm font-semibold">Change password</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TextInput
                  icon="lock"
                  togglePassword
                  className="mt-1 sm:col-span-2"
                  type="password"
                  placeholder="Current Password"
                  value={pwCurrent}
                  onChange={(e) => setPwCurrent(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <TextInput
                  icon="lock"
                  togglePassword
                  className="mt-1"
                  type="password"
                  placeholder="New Password"
                  value={pwNew}
                  onChange={(e) => setPwNew(e.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
                <TextInput
                  icon="lock"
                  togglePassword
                  className="mt-1"
                  type="password"
                  placeholder="Confirm New Password"
                  value={pwConfirm}
                  onChange={(e) => setPwConfirm(e.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
              </div>
            </div>

            <button
              disabled={saving}
              className="btn-primary w-full py-3 text-base font-semibold rounded-2xl disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>

            <p className="text-xs text-gray-400 dark:text-slate-500 text-center">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="text-indigo-500 hover:underline"
              >
                Back to sign in
              </button>
            </p>
          </div>
        </form>

        {verifyOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm px-6">
            <div className="glass-strong w-full max-w-sm p-6 space-y-4 rounded-3xl animate-pop">
              <div>
                <h2 className="text-xl font-bold">Verify password</h2>
                <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
                  Confirm your new password to finish the update.
                </p>
              </div>
              {verifyError && (
                <div className="bg-red-50/90 text-red-600 dark:bg-red-950/60 dark:text-red-400 text-sm p-3 rounded-xl animate-pop backdrop-blur">
                  {verifyError}
                </div>
              )}
              <TextInput
                icon="lock"
                togglePassword
                type="password"
                placeholder="Verify Password"
                value={verifyValue}
                onChange={(e) => setVerifyValue(e.target.value)}
                autoComplete="new-password"
              />
              <button
                disabled={saving}
                onClick={submitVerify}
                className="btn-primary w-full disabled:opacity-50"
              >
                Verify &amp; Update
              </button>
              <button
                type="button"
                onClick={() => setVerifyOpen(false)}
                className="btn-secondary w-full disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
