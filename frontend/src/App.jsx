import { lazy } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoadingSpinner from './components/ui/LoadingSpinner';
import Login from './pages/Login';
import { ForgotPassword, ResetPassword, PublicReceipt } from './pages/PublicPages';

const Home = lazy(() => import('./pages/Home'));
const Reports = lazy(() => import('./pages/Dashboard'));
const POS = lazy(() => import('./pages/POS'));
const Products = lazy(() => import('./pages/Products'));
const Categories = lazy(() => import('./pages/Categories'));
const Customers = lazy(() => import('./pages/Customers'));
const Sales = lazy(() => import('./pages/Sales'));
const Users = lazy(() => import('./pages/Users'));
const Settings = lazy(() => import('./pages/Settings'));
const MyProfile = lazy(() => import('./pages/Account').then((m) => ({ default: m.MyProfile })));
const ChangePassword = lazy(() => import('./pages/Account').then((m) => ({ default: m.ChangePassword })));

// Routes must match the paths in src/const/navigation.js.
function Guard({ role, children }) {
  const { can } = useAuth();
  return can(role) ? children : <Navigate to="/home" replace />;
}

export default function App() {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();

  // Public pages work whether or not someone is signed in.
  if (pathname.startsWith('/r/')) return <Routes><Route path="/r/:token" element={<PublicReceipt />} /></Routes>;
  if (pathname === '/reset-password') return <ResetPassword />;
  if (loading) return <LoadingSpinner open />;
  if (!user) {
    return (
      <Routes>
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="*" element={<Login />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/home" replace />} />
        <Route path="home" element={<Home />} />
        <Route path="pos" element={<POS />} />
        <Route path="sales" element={<Sales />} />
        <Route path="customers" element={<Guard role="manager"><Customers /></Guard>} />
        <Route path="products" element={<Guard role="manager"><Products /></Guard>} />
        <Route path="categories" element={<Guard role="manager"><Categories /></Guard>} />
        <Route path="reports" element={<Guard role="manager"><Reports /></Guard>} />
        <Route path="dashboard" element={<Navigate to="/reports" replace />} />
        <Route path="users" element={<Guard role="admin"><Users /></Guard>} />
        <Route path="settings" element={<Guard role="super_admin"><Settings /></Guard>} />
        <Route path="account/profile" element={<MyProfile />} />
        <Route path="account/password" element={<ChangePassword />} />
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Route>
    </Routes>
  );
}
