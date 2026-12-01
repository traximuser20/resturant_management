import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import api from '../lib/api';
import { setAuth as setAuthAction } from '../store/authSlice';
import type { AppDispatch } from '../store';

export default function Login() {
  const [email, setEmail] = useState(import.meta.env.VITE_DEMO_EMAIL || 'admin@demo.com');
  const [password, setPassword] = useState(import.meta.env.VITE_DEMO_PASSWORD || 'admin123');
  const [restaurantId, setRestaurantId] = useState(import.meta.env.VITE_DEMO_RESTAURANT_ID || '');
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

  useEffect(() => {
    if (restaurantId && email && password) {
      doLogin();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-100 via-amber-50 to-indigo-200 dark:from-gray-900 dark:to-gray-800">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <img src="/logo.svg" alt="logo" className="w-20 h-20 mx-auto mb-2" />
          <h1 className="text-3xl font-bold animate-fade-in text-indigo-700 dark:text-indigo-400">Resto Manager</h1>
          <p className="text-gray-500 dark:text-slate-400 dark:text-slate-400 mt-1">Sign in to your restaurant</p>
        </div>
        <form onSubmit={submit} className="bg-white dark:bg-slate-800 p-8 rounded-3xl shadow-xl space-y-4 border border-indigo-100 dark:border-slate-700">
          {error && <div className="bg-red-50 text-red-600 text-sm p-3 rounded-xl">{error}</div>}
          <input className="input w-full" placeholder="Restaurant ID" value={restaurantId} onChange={(e) => setRestaurantId(e.target.value)} required />
          <input className="input w-full" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input className="input w-full" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button disabled={loading} className="btn-primary w-full disabled:opacity-50">
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
          <p className="text-xs text-gray-400 text-center">Demo: admin@demo.com / admin123</p>
        </form>
      </div>
    </div>
  );
}
