// Ported from the AFC portal (src/components/screens/TopHeader.js): logo on the left (with the
// phone menu button), theme toggle and profile dropdown on the right.
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Avatar, Chip, IconButton, Tooltip } from '@mui/material';
import Logout from '@mui/icons-material/Logout';
import Menu from '@mui/icons-material/Menu';
import Lock from '@mui/icons-material/Lock';
import Person from '@mui/icons-material/Person';
import LightMode from '@mui/icons-material/LightMode';
import DarkMode from '@mui/icons-material/DarkMode';
import FullscreenRounded from '@mui/icons-material/FullscreenRounded';

import '../styles/topHeader.css';
import { useAuth, ROLE_LABELS } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { TOGGLE_SIDE_NAV } from './SideNav';
import { BrandLogo } from './common';

const TopHeader = ({ onSignOut }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { settings, mode, toggleMode } = useSettings();
  const [openMenu, setOpenMenu] = useState(false);
  const profileRef = useRef();
  const darkMode = mode === 'dark';

  const goTo = (path) => { navigate(path); setOpenMenu(false); };

  useEffect(() => {
    const handleClickOutside = (e) => { if (profileRef.current && !profileRef.current.contains(e.target)) setOpenMenu(false); };
    const handleResize = () => { if (window.innerWidth > 800) setOpenMenu(false); };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('resize', handleResize);
    return () => { document.removeEventListener('mousedown', handleClickOutside); window.removeEventListener('resize', handleResize); };
  }, []);

  return (
    <header className="header">
      {/* LEFT: menu button (phones) + logo */}
      <div className="header-left">
        <IconButton className="mobile-menu-icon" aria-label="Open menu" onClick={() => window.dispatchEvent(new Event(TOGGLE_SIDE_NAV))}>
          <Menu />
        </IconButton>
        <div className="header-brand" onClick={() => goTo('/home')} role="link" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && goTo('/home')}>
          <BrandLogo size={38} />
          <div className="header-brand-text">
            <strong>{settings.company_name}</strong>
            {settings.tagline && <span>{settings.tagline}</span>}
          </div>
        </div>
      </div>

      <div className="header-center" />

      {/* RIGHT SIDE */}
      <div className="header-right">
        <Chip size="small" variant="outlined" className="hide-in-mobile" label={`${settings.currency} · ${settings.timezone}`} />
        {location.pathname.startsWith('/pos') && (
          <Tooltip title="Full screen">
            <IconButton className="theme-icon-btn hide-in-mobile" onClick={() => document.documentElement.requestFullscreen?.()} aria-label="Full screen">
              <FullscreenRounded />
            </IconButton>
          </Tooltip>
        )}
        <IconButton className="theme-icon-btn" onClick={toggleMode} aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'} title={darkMode ? 'Light mode' : 'Dark mode'}>
          {darkMode ? <LightMode /> : <DarkMode />}
        </IconButton>

        {/* PROFILE DROPDOWN */}
        <div className="profile-section" ref={profileRef} onClick={() => setOpenMenu(!openMenu)}>
          <Avatar className="profile-avatar">{user?.name?.charAt(0).toUpperCase()}</Avatar>
          <span className="header-name">Welcome, {user?.name?.split(' ')[0]}</span>

          {openMenu && (
            <div className="dropdown-menu" onClick={(e) => e.stopPropagation()}>
              <div className="dropdown-user">
                <strong>{user?.name}</strong>
                <span>{ROLE_LABELS[user?.role]}</span>
              </div>
              <div className="dropdown-item" onClick={() => goTo('/account/profile')}><Person /> My profile</div>
              <div className="dropdown-item" onClick={() => goTo('/account/password')}><Lock /> Change password</div>
              <div className="dropdown-item" onClick={() => { setOpenMenu(false); onSignOut(); }}><Logout /> Sign out</div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default TopHeader;
