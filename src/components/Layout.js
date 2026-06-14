import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout({ children }) {
  const location = useLocation();
  const { userRole, orgName, currentUser } = useAuth();

const navItems = [
  { path: '/stock', label: 'Stock', icon: '📦' },
  { path: '/orders', label: 'Orders', icon: '📋' },
  { path: '/log', label: 'Activity Log', icon: '🕓' },
  { path: '/analytics', label: 'Analytics', icon: '📊' },
  { path: '/users', label: 'Users', icon: '👥' },
  { path: '/settings', label: 'Settings', icon: '⚙️' },
];

  return (
    <div style={styles.shell}>
      {/* Sidebar */}
      <aside style={styles.sidebar}>
        {/* Brand */}
        <div style={styles.brand}>
          <span style={styles.brandIcon}>📦</span>
          <div>
            <div style={styles.brandName}>StockSpace</div>
            <div style={styles.orgName}>{orgName || '...'}</div>
          </div>
        </div>

        {/* Nav */}
        <nav style={styles.nav}>
          {navItems.map(item => {
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                style={{ textDecoration: 'none' }}
              >
                <div style={{ ...styles.navItem, ...(active ? styles.navItemActive : {}) }}
                  className="card-hover"
                >
                  <span style={styles.navIcon}>{item.icon}</span>
                  <span style={{ ...styles.navLabel, ...(active ? styles.navLabelActive : {}) }}>
                    {item.label}
                  </span>
                  {active && <div style={styles.activeDot} />}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Bottom user info */}
      <div style={styles.sidebarBottom}>
  <Link to="/settings" style={{ textDecoration: 'none' }}>
    <div style={{
      ...styles.userInfo,
      cursor: 'pointer',
      transition: 'background-color 0.15s ease',
    }}
      className="card-hover"
    >
    <div style={{
  ...styles.avatar,
  backgroundColor: (() => {
    const colors = ['#3b82f6', '#8b5cf6', '#ec4899', '#f97316', '#16a34a', '#0891b2', '#dc2626'];
    let hash = 0;
    const str = currentUser?.email || '';
    for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  })(),
}}>
  {currentUser?.email?.[0].toUpperCase()}
</div>
      <div style={styles.userDetails}>
        <div style={styles.userEmail}>{currentUser?.email}</div>
        <div style={styles.userRole}>{userRole} · Settings</div>
      </div>
    </div>
  </Link>
</div>
      </aside>

      {/* Main content */}
      <main style={styles.main}>
        <div style={styles.content} className="fade-in">
          {children}
        </div>
      </main>
    </div>
  );
}

const styles = {
  shell: {
    display: 'flex',
    minHeight: '100vh',
    backgroundColor: '#f1f5f9',
  },
  sidebar: {
    width: '240px',
    minWidth: '240px',
    backgroundColor: '#ffffff',
    borderRight: '1px solid #e2e8f0',
    display: 'flex',
    flexDirection: 'column',
    position: 'sticky',
    top: 0,
    height: '100vh',
    boxShadow: '2px 0 8px rgba(0,0,0,0.04)',
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '20px 16px',
    borderBottom: '1px solid #f1f5f9',
  },
  brandIcon: { fontSize: '28px' },
  brandName: {
    fontSize: '16px',
    fontWeight: '700',
    color: '#1e293b',
    lineHeight: 1.2,
  },
  orgName: {
    fontSize: '11px',
    color: '#94a3b8',
    fontWeight: '500',
    marginTop: '2px',
    maxWidth: '160px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  nav: {
    flex: 1,
    padding: '12px 10px',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px 12px',
    borderRadius: '8px',
    cursor: 'pointer',
    position: 'relative',
    transition: 'all 0.15s ease',
  },
  navItemActive: {
    backgroundColor: '#eff6ff',
  },
  navIcon: { fontSize: '16px', width: '20px', textAlign: 'center' },
  navLabel: {
    fontSize: '14px',
    fontWeight: '500',
    color: '#64748b',
  },
  navLabelActive: {
    color: '#3b82f6',
    fontWeight: '600',
  },
  activeDot: {
    position: 'absolute',
    right: '10px',
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#3b82f6',
  },
  sidebarBottom: {
    padding: '12px',
    borderTop: '1px solid #f1f5f9',
  },
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px',
    backgroundColor: '#f8fafc',
    borderRadius: '8px',
    marginBottom: '8px',
  },
  avatar: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    backgroundColor: '#3b82f6',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '13px',
    fontWeight: '700',
    flexShrink: 0,
  },
  userDetails: { overflow: 'hidden' },
  userEmail: {
    fontSize: '11px',
    color: '#475569',
    fontWeight: '500',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  userRole: {
    fontSize: '10px',
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginTop: '2px',
  },
  signOutBtn: {
    width: '100%',
    padding: '8px',
    backgroundColor: 'transparent',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    color: '#64748b',
    fontSize: '13px',
    cursor: 'pointer',
  },
  main: {
    flex: 1,
    overflow: 'auto',
  },
  content: {
    padding: '28px 32px',
    maxWidth: '1400px',
  },
};