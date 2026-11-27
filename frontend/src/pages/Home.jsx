// Role home, as in the AFC portal (RoleDashboard.js): a welcome heading, then one card per page
// under the same headings as the side menu. Cards come from src/const/navigation.js.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/dashboard.css';
import { useAuth, ROLE_LABELS } from '../context/AuthContext';
import { useFormat } from '../context/SettingsContext';
import { navItemsFor, ROLE_INTROS } from '../const/navigation';
import { api } from '../api/client';

export default function Home() {
  const { user, can } = useAuth();
  const fmt = useFormat();
  const [today, setToday] = useState(null);
  const config = ROLE_INTROS[user.role];

  // Managers and up get a one-line summary of today above the cards.
  useEffect(() => {
    if (!can('manager')) return;
    let alive = true;
    api.get('/reports/dashboard', { days: 7 }).then((d) => alive && setToday(d)).catch(() => {});
    return () => { alive = false; };
  }, [can]);

  const sections = [];
  navItemsFor(user.role).filter((item) => !item.home).forEach((item) => {
    if (item.group || !sections.length) sections.push({ title: item.group || '', cards: [] });
    sections[sections.length - 1].cards.push(item);
  });

  return (
    <div className="dashboard">
      <div className="dashboard-head">
        <span className="role-chip">{ROLE_LABELS[user.role]}</span>
        <h1>{user?.name ? `Welcome, ${user.name.split(' ')[0]}` : config.title}</h1>
        <p>{config.intro}</p>
      </div>

      {today && (
        <Link to="/reports" className="dashboard-notice">
          <strong>Today so far: {fmt.money(today.kpis.today_revenue)} from {fmt.number(today.kpis.today_orders)} orders</strong>
          <span>
            {today.kpis.low_stock_count > 0
              ? `${today.kpis.low_stock_count} products are low on stock.`
              : 'Stock levels look healthy.'}
          </span>
          <span className="dashboard-notice-go">Open the reports</span>
        </Link>
      )}

      {sections.map((sec) => (
        <section key={sec.title || 'main'} className="dashboard-section">
          {sec.title && <h2 className="dashboard-section-title">{sec.title}</h2>}
          <div className="dashboard-grid">
            {sec.cards.map(({ icon: Icon, label, text, path, ready }) => {
              const body = (
                <>
                  <span className="dashboard-icon"><Icon /></span>
                  <h3>{label}</h3>
                  <p>{text}</p>
                  {!ready && <span className="dashboard-soon">Coming soon</span>}
                </>
              );
              return ready
                ? <Link key={path} to={path} className="dashboard-card">{body}</Link>
                : <div key={path} className="dashboard-card is-disabled" aria-disabled="true">{body}</div>;
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
