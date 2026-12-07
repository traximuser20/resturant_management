import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Login from './pages/Login';
import Register from './pages/Register';
import Forgot from './pages/Forgot';
import Profile from './pages/Profile';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import MenuPage from './pages/Menu';
import OrdersPage from './pages/Orders';
import KDSPage from './pages/KDS';
import TablesPage from './pages/Tables';
import ReservationsPage from './pages/Reservations';
import InventoryPage from './pages/Inventory';
import BillingPage from './pages/Billing';
import StaffPage from './pages/Staff';
import CrmPage from './pages/Crm';
import ReportsPage from './pages/Reports';
import AuditPage from './pages/Audit';
import PublicOrder from './pages/PublicOrder';
import { useSelector } from 'react-redux';
import type { RootState } from './store';
import { ToastProvider } from './lib/toast';
import ErrorBoundary from './components/ErrorBoundary';

const qc = new QueryClient();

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
          </BrowserRouter>
        </QueryClientProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
