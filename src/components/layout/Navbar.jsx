import React, { useState, useEffect } from 'react';
import { FiSearch, FiBell, FiMenu } from 'react-icons/fi';
import { notificationApi } from '../../services/api.js';

const Navbar = ({ isMobileOpen, setIsMobileOpen }) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const data = await notificationApi.getAll();
        if (Array.isArray(data)) {
          const formatted = data.map((n, idx) => ({
            id: n.id || `ALT-${idx + 1}`,
            time: n.created_at ? new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Live',
            type: n.missing_ppe ? 'unsafe' : 'safe',
            employee: n.employee_name || 'Worker',
            location: n.zone_name || 'Facility',
            message: n.missing_ppe ? `Missing ${n.missing_ppe} detected` : 'Safety check completed',
          }));
          setAlerts(formatted);
        }
      } catch (err) {
        console.error('Error fetching alerts from Supabase:', err);
      }
    };
    fetchAlerts();
  }, []);

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button 
          className="mobile-toggle"
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          aria-label="Toggle menu"
        >
          <FiMenu />
        </button>

        <div className="system-badge">
          <span className="pulse-dot"></span>
          <span>AI Engine Active</span>
        </div>
      </div>

      <div className="navbar-right">
        <div className="navbar-search">
          <FiSearch className="search-icon" />
          <input 
            type="text" 
            placeholder="Search worker, camera, or alert..." 
            className="form-control"
          />
        </div>

        <div className="icon-btn-badge">
          <button 
            className="btn-icon btn-outline"
            onClick={() => setShowNotifications(!showNotifications)}
            title="Notifications"
          >
            <FiBell />
          </button>
          {alerts.length > 0 && (
            <span className="badge-count">{alerts.length}</span>
          )}

          {showNotifications && (
            <div className="card" style={{
              position: 'absolute',
              top: '50px',
              right: '0',
              width: '320px',
              zIndex: 100,
              padding: '16px',
              boxShadow: 'var(--shadow-xl)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontWeight: 600 }}>
                <span>Recent System Alerts</span>
                {alerts.length > 0 && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--primary)', cursor: 'pointer' }} onClick={() => setAlerts([])}>
                    Clear all
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '240px', overflowY: 'auto' }}>
                {alerts.length > 0 ? (
                  alerts.map((alert) => (
                    <div key={alert.id} style={{
                      padding: '8px 12px',
                      borderRadius: 'var(--border-radius-sm)',
                      background: alert.type === 'unsafe' ? '#FEF2F2' : '#F0FDF4',
                      fontSize: '0.8rem',
                      borderLeft: `3px solid ${alert.type === 'unsafe' ? 'var(--danger)' : 'var(--success)'}`
                    }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{alert.message}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px' }}>{alert.time} • {alert.location}</div>
                    </div>
                  ))
                ) : (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', padding: '16px 0' }}>
                    No unread notifications in database.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="admin-profile">
          <div className="admin-avatar">
            SA
          </div>
          <div className="admin-details">
            <span className="admin-name">System Admin</span>
            <span className="admin-role">Safety Administrator</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
