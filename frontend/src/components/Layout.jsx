// App shell in the AFC portal layout: top header across the page, sticky side menu on the left,
// page content on the right. On phones the side menu becomes a drawer opened from the header.
import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import TopHeader from './TopHeader';
import SideNav from './SideNav';
import { useAuth } from '../context/AuthContext';
import { useSnackbar } from './ui/CustomSnackbar';
import { InlineSpinner, useLoading } from './ui/LoadingSpinner';

export default function Layout() {
  const { user, logout } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const loading = useLoading();
  const location = useLocation();
  const isTill = location.pathname.startsWith('/pos');

  // Same sign-out flow as the AFC header: spinner, success toast, then back to sign in.
  const signOut = () => {
    loading.show('Signing out');
    enqueueSnackbar('You have signed out. See you next time!', { variant: 'success' });
    setTimeout(() => { loading.hide(); logout(); }, 800);
  };

  return (
    <>
      <TopHeader onSignOut={signOut} />
      <div className="app-shell">
        <SideNav user={user} onSignOut={signOut} />
        <main className={`app-main${isTill ? ' is-till' : ''}`}>
          <div style={{ maxWidth: isTill ? 'none' : 1600, margin: '0 auto' }}>
            <Suspense fallback={<InlineSpinner />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </>
  );
}
