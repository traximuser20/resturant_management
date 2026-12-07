import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import api from '../lib/api';
import { setAuth as setAuthAction } from '../store/authSlice';
import type { AppDispatch } from '../store';
import TextInput from '../components/TextInput';

export default function Login() {
  // No credentials are prefilled: the fields start empty on purpose. The only
  // thing carried over is a Restaurant ID recovered on /forgot (sessionStorage).
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [restaurantId, setRestaurantId] = useState(
    sessionStorage.getItem('recover:restaurantId') || '',
  );
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();

  const doLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/auth/login', { email, password, restaurantId });
      dispatch(setAuthAction({ user: res.data.user, token: res.data.accessToken }));
      sessionStorage.removeItem('recover:restaurantId');
      navigate('/dashboard');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await doLogin();
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-br from-indigo-100 via-amber-50 to-indigo-200 dark:from-gray-950 dark:via-slate-900 dark:to-indigo-950">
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
          <h1 className="text-4xl font-extrabold tracking-tight gradient-text">Resto Manager</h1>
          <p className="text-gray-500 dark:text-slate-400 mt-2">Sign in to your restaurant</p>
        </div>
        <form onSubmit={submit} className="glass-strong p-8 space-y-4">
          {error && (
            <div className="bg-red-50/90 text-red-600 dark:bg-red-950/60 dark:text-red-400 text-sm p-3 rounded-xl animate-pop backdrop-blur">
              {error}
            </div>
          )}
          <TextInput
            icon="store"
            placeholder="Restaurant ID"
            value={restaurantId}
            onChange={(e) => setRestaurantId(e.target.value)}
            autoComplete="off"
            required
          />
          <TextInput
            icon="mail"
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            required
          />
          <TextInput
            icon="lock"
            togglePassword
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
          <button disabled={loading} className="btn-primary w-full disabled:opacity-50">
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
          <div className="flex items-center justify-between text-xs">
            <Link to="/forgot" className="text-indigo-500 hover:underline">
              Forgot email, password or Restaurant ID?
            </Link>
            <Link to="/register" className="text-indigo-500 hover:underline">
              Create account
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
