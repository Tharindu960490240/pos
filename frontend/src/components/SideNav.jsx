// Ported from the AFC portal (src/components/SideNav.js): sticky side menu with collapsible
// group headings, collapse-to-icons (remembered), and a drawer on phones opened from the top bar.
import React, { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import ButtonBase from '@mui/material/ButtonBase';
import IconButton from '@mui/material/IconButton';
import Logout from '@mui/icons-material/Logout';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import Close from '@mui/icons-material/Close';

import '../styles/sideNav.css';
import { navItemsFor } from '../const/navigation';
import { ROLE_LABELS } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { PRODUCT } from '../const/product';

// Event the top bar's menu button fires on phones
export const TOGGLE_SIDE_NAV = 'pos:toggle-side-nav';

const STORAGE_KEY = 'sideNavCollapsed';
const GROUPS_KEY = 'sideNavClosedGroups';

const readCollapsed = () => { try { return localStorage.getItem(STORAGE_KEY) === '1'; } catch { return false; } };
const readClosed = () => { try { return JSON.parse(localStorage.getItem(GROUPS_KEY) || '[]'); } catch { return []; } };

const SideNav = ({ user, onSignOut }) => {
  const items = navItemsFor(user?.role);
  const location = useLocation();
  const { mode } = useSettings();

  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [closed, setClosed] = useState(readClosed);

  const toggleGroup = (g) => {
    setClosed((c) => {
      const next = c.includes(g) ? c.filter((x) => x !== g) : [...c, g];
      try { localStorage.setItem(GROUPS_KEY, JSON.stringify(next)); } catch { /* optional */ }
      return next;
    });
  };

  // each item belongs to the heading above it; the group holding the open page is never hidden
  let current = null;
  const grouped = items.map((it) => {
    if (it.group) current = it.group;
    return { ...it, inGroup: it.home ? null : current };
  });
  const activeGroup = (grouped.find((it) => it.ready && !it.home && location.pathname.startsWith(it.path)) || {}).inGroup;
  const isClosed = (g) => !collapsed && g && g !== activeGroup && closed.includes(g);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    try { localStorage.setItem(STORAGE_KEY, next ? '1' : '0'); } catch { /* optional */ }
  };

  // phones: the top bar menu button opens the drawer
  useEffect(() => {
    const toggle = () => setMobileOpen((open) => !open);
    const onResize = () => { if (window.innerWidth > 800) setMobileOpen(false); };
    window.addEventListener(TOGGLE_SIDE_NAV, toggle);
    window.addEventListener('resize', onResize);
    return () => { window.removeEventListener(TOGGLE_SIDE_NAV, toggle); window.removeEventListener('resize', onResize); };
  }, []);

  // close the drawer after choosing a page
  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  if (!items.length) return null;

  return (
    <>
      <aside className={`sidenav${collapsed ? ' is-collapsed' : ''}${mobileOpen ? ' is-open' : ''}`} aria-label="Main menu">
        {/* phones only: who is signed in + close */}
        <div className="sidenav-mobile-head">
          <div>
            <strong>{user?.name}</strong>
            <span>{ROLE_LABELS[user?.role]}</span>
          </div>
          <IconButton className="sidenav-close" aria-label="Close menu" onClick={() => setMobileOpen(false)}>
            <Close />
          </IconButton>
        </div>

        <nav className="sidenav-list">
          {grouped.map(({ icon: Icon, label, path, ready, home, group, inGroup }) => (
            <React.Fragment key={path}>
              {group && (
                <button type="button" className={`sidenav-group${isClosed(group) ? ' is-closed' : ''}`}
                  aria-expanded={!isClosed(group)} onClick={() => toggleGroup(group)}>
                  <span>{group}</span>
                  <ChevronRight fontSize="inherit" className="sidenav-group-arrow" />
                </button>
              )}

              {isClosed(inGroup) ? null : ready ? (
                <NavLink to={path} end={Boolean(home)} title={collapsed ? label : undefined}
                  className={({ isActive }) => `sidenav-item${isActive ? ' is-active' : ''}`}>
                  <Icon />
                  <span className="sidenav-label">{label}</span>
                </NavLink>
              ) : (
                <div className="sidenav-item is-disabled" aria-disabled="true" title={collapsed ? `${label} (coming soon)` : undefined}>
                  <Icon />
                  <span className="sidenav-label">{label}</span>
                  <span className="sidenav-soon">Soon</span>
                </div>
              )}
            </React.Fragment>
          ))}
        </nav>

        <div className="sidenav-footer">
          <div className="sidenav-product" title="T&S POS">
            <img className="sidenav-product-full" src={mode === 'dark' ? PRODUCT.logoWhite : PRODUCT.logo} alt="T&S POS" />
            <img className="sidenav-product-icon" src={PRODUCT.icon} alt="T&S POS" />
          </div>
          <ButtonBase className="sidenav-item sidenav-signout" onClick={() => { setMobileOpen(false); onSignOut(); }}>
            <Logout />
            <span className="sidenav-label">Sign out</span>
          </ButtonBase>

          <ButtonBase className="sidenav-item sidenav-collapse" onClick={toggleCollapsed}
            aria-label={collapsed ? 'Expand menu' : 'Collapse menu'} title={collapsed ? 'Expand menu' : undefined}>
            {collapsed ? <ChevronRight /> : <ChevronLeft />}
            <span className="sidenav-label">Collapse</span>
          </ButtonBase>
        </div>
      </aside>

      {mobileOpen && <div className="sidenav-overlay" onClick={() => setMobileOpen(false)} />}
    </>
  );
};

export default SideNav;
