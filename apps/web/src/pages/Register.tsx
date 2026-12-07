import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import api from '../lib/api';
import { setAuth as setAuthAction } from '../store/authSlice';
import type { AppDispatch } from '../store';
import { useToast } from '../lib/toast';
import TextInput from '../components/TextInput';

export default function Register() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [restaurantId, setRestaurantId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const toast = useToast();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (password !== confirm) return setError('Passwords do not match.');

    setLoading(true);
    try {
      const res = await api.post('/auth/register', {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        restaurantId: restaurantId.trim(),
        email: email.trim(),
        password,
      });
      dispatch(setAuthAction({ user: res.data.user, token: res.data.accessToken }));
      toast.success('Account created', `Welcome, ${firstName.trim()}!`);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-br from-indigo-100 via-amber-50 to-indigo-200 dark:from-gray-950 dark:via-slate-900 dark:to-indigo-950 py-10">
      {/* animated aurora blobs */}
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
          <h1 className="text-4xl font-extrabold tracking-tight gradient-text">
            Create your account
          </h1>
          <p className="text-gray-500 dark:text-slate-400 mt-2">Join a restaurant workspace</p>
        </div>

        <form onSubmit={submit} className="glass-strong p-8 space-y-4">
          {error && (
            <div className="bg-red-50/90 text-red-600 dark:bg-red-950/60 dark:text-red-400 text-sm p-3 rounded-xl animate-pop backdrop-blur">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-gray-500 dark:text-slate-400">
                First name
              </span>
              <TextInput
                icon="user"
                className="input w-full mt-1"
                placeholder="First Name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                autoComplete="given-name"
                required
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-gray-500 dark:text-slate-400">
                Last name
              </span>
              <TextInput
                icon="user"
                className="input w-full mt-1"
                placeholder="Last Name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                autoComplete="family-name"
                required
              />
            </label>
          </div>

          <TextInput
            icon="store"
            className="input w-full mt-1"
            placeholder="Restaurant ID"
            value={restaurantId}
            onChange={(e) => setRestaurantId(e.target.value)}
            required
          />
          <span className="text-[11px] text-gray-400 dark:text-slate-500">
            Ask your manager, or{' '}
            <Link to="/forgot" className="text-indigo-500 hover:underline">
              recover it
            </Link>
            .
          </span>

          <label className="block">
            <span className="text-xs font-medium text-gray-500 dark:text-slate-400">Email</span>
            <TextInput
              icon="mail"
              className="input w-full mt-1"
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-gray-500 dark:text-slate-400">
                Password
              </span>
              <TextInput
                icon="lock"
                togglePassword
                className="input w-full mt-1"
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                minLength={6}
                required
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-gray-500 dark:text-slate-400">
                Confirm password
              </span>
              <TextInput
                icon="lock"
                togglePassword
                className="input w-full mt-1"
                type="password"
                placeholder="Confirm Password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
                minLength={6}
                required
              />
            </label>
          </div>

          <button disabled={loading} className="btn-primary w-full disabled:opacity-50">
            {loading ? 'Creating account…' : 'Create Account'}
          </button>

          <p className="text-xs text-gray-400 dark:text-slate-500 text-center">
            Already have an account?{' '}
            <Link to="/login" className="text-indigo-500 hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
