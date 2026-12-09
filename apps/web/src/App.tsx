import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Layout from './components/Layout';
import { useSelector } from 'react-redux';
import type { RootState } from './store';
import { ToastProvider } from './lib/toast';
import ErrorBoundary from './components/ErrorBoundary';

// Route-level code splitting: each page is fetched on first visit instead of
// shipping every module in the initial bundle.
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Forgot = lazy(() => import('./pages/Forgot'));
const Profile = lazy(() => import('./pages/Profile'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const MenuPage = lazy(() => import('./pages/Menu'));
const OrdersPage = lazy(() => import('./pages/Orders'));
const KDSPage = lazy(() => import('./pages/KDS'));
const TablesPage = lazy(() => import('./pages/Tables'));
const ReservationsPage = lazy(() => import('./pages/Reservations'));
const InventoryPage = lazy(() => import('./pages/Inventory'));
const BillingPage = lazy(() => import('./pages/Billing'));
const StaffPage = lazy(() => import('./pages/Staff'));
const CrmPage = lazy(() => import('./pages/Crm'));
const ReportsPage = lazy(() => import('./pages/Reports'));
const AuditPage = lazy(() => import('./pages/Audit'));
const PublicOrder = lazy(() => import('./pages/PublicOrder'));

const qc = new QueryClient();

function RouteFallback() {
  return (
    <div
      className="min-h-[40vh] flex items-center justify-center text-sm text-slate-500 dark:text-slate-400"
      role="status"
    >
      Loading…
    </div>
  );
}

function Protected({ children }: { children: React.ReactNode }) {
  const token = useSelector((s: RootState) => s.auth.accessToken);
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <QueryClientProvider client={qc}>
          <BrowserRouter>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot" element={<Forgot />} />
                <Route path="/order/:token" element={<PublicOrder />} />
                <Route
                  path="/"
                  element={
                    <Protected>
                      <Layout />
                    </Protected>
                  }
                >
                  <Route index element={<Navigate to="/dashboard" replace />} />
                  <Route path="dashboard" element={<Dashboard />} />
                  <Route
                    path="profile"
                    element={
                      <Protected>
                        <Profile />
                      </Protected>
                    }
                  />
                  <Route path="menu" element={<MenuPage />} />
                  <Route path="orders" element={<OrdersPage />} />
                  <Route path="kds" element={<KDSPage />} />
                  <Route path="tables" element={<TablesPage />} />
                  <Route path="reservations" element={<ReservationsPage />} />
                  <Route path="inventory" element={<InventoryPage />} />
                  <Route path="billing" element={<BillingPage />} />
                  <Route path="staff" element={<StaffPage />} />
                  <Route path="crm" element={<CrmPage />} />
                  <Route path="reports" element={<ReportsPage />} />
                  <Route path="audit" element={<AuditPage />} />
                  <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Route>
              </Routes>
            </Suspense>
          </BrowserRouter>
        </QueryClientProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
