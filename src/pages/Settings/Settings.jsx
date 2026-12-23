import React, { useState } from 'react';
import { 
  FiSettings, 
  FiSliders, 
  FiMoon, 
  FiSun, 
  FiBell, 
  FiInfo, 
  FiSave, 
  FiCheckCircle 
} from 'react-icons/fi';
import Badge from '../../components/ui/Badge';

const Settings = () => {
  const [companyName, setCompanyName] = useState('Acme Heavy Industries');
  const [systemName, setSystemName] = useState('Safeguard PPE AI Console');
  const [confidence, setConfidence] = useState(85);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [showSavedToast, setShowSavedToast] = useState(false);

  const toggleTheme = () => {
    const newTheme = !isDarkMode;
    setIsDarkMode(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme ? 'dark' : 'light');
  };

  const handleSave = (e) => {
    e.preventDefault();
    setShowSavedToast(true);
    setTimeout(() => setShowSavedToast(false), 3500);
  };

  return (
    <div className="settings-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <FiSettings style={{ color: 'var(--primary)' }} />
            System Preferences & AI Parameters
          </h1>
          <p className="page-subtitle">Configure AI model sensitivity thresholds, display parameters & system alerts</p>
        </div>
      </div>

      {showSavedToast && (
        <div className="toast toast-success" style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 1000 }}>
          <FiCheckCircle style={{ fontSize: '1.3rem' }} />
          <span>System Settings Saved Successfully!</span>
        </div>
      )}

      <form onSubmit={handleSave}>
        <div className="grid-2" style={{ marginBottom: '24px' }}>
          {/* General Information Card */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">General Enterprise Information</h3>
            </div>

            <div className="form-group">
              <label className="form-label">Company / Facility Name</label>
              <input 
                type="text" 
                className="form-control"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">System Platform Designation</label>
              <input 
                type="text" 
                className="form-control"
                value={systemName}
                onChange={(e) => setSystemName(e.target.value)}
                required
              />
            </div>
          </div>

          {/* AI Detection Parameters Card */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <FiSliders style={{ color: 'var(--primary)' }} />
                AI Model Detection Confidence Threshold
              </h3>
              <Badge variant="info">{confidence}% Confidence</Badge>
            </div>

            <div style={{ padding: '12px 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.85rem', fontWeight: 600 }}>
                <span>Strictness Level: {confidence >= 85 ? 'High (Fewer False Positives)' : 'Balanced'}</span>
                <span style={{ color: 'var(--primary)' }}>{confidence}%</span>
              </div>
              <input 
                type="range" 
                min="50" 
                max="99" 
                value={confidence} 
                onChange={(e) => setConfidence(e.target.value)}
                style={{ width: '100%', accentColor: 'var(--primary)', cursor: 'pointer' }}
              />
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '8px' }}>
                Minimum confidence score required for AI inference bounding box validation on Helmet, Vest, and Boots.
              </p>
            </div>
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: '28px' }}>
          {/* Appearance & Theme Switch */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Interface Visual Theme</h3>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                {isDarkMode ? <FiMoon style={{ fontSize: '1.4rem', color: 'var(--primary)' }} /> : <FiSun style={{ fontSize: '1.4rem', color: 'var(--warning)' }} />}
                <div>
                  <div style={{ fontWeight: 600 }}>{isDarkMode ? 'Dark Industrial Theme' : 'Light Executive Theme'}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Toggle visual display contrast palette</div>
                </div>
              </div>

              <label className="toggle-switch">
                <input 
                  type="checkbox" 
                  checked={isDarkMode} 
                  onChange={toggleTheme}
                />
                <span className="slider-round"></span>
              </label>
            </div>
          </div>

          {/* Notifications Toggle */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <FiBell style={{ color: 'var(--primary)' }} />
                Real-Time Audio & Desktop Alerts
              </h3>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0' }}>
              <div>
                <div style={{ fontWeight: 600 }}>Safety Violation Audio Chimes</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Play high-priority acoustic alert on unsafe worker detection</div>
              </div>

              <label className="toggle-switch">
                <input 
                  type="checkbox" 
                  checked={notificationsEnabled} 
                  onChange={(e) => setNotificationsEnabled(e.target.checked)}
                />
                <span className="slider-round"></span>
              </label>
            </div>
          </div>
        </div>

        {/* About System Card */}
        <div className="card" style={{ marginBottom: '28px' }}>
          <div className="card-header">
            <h3 className="card-title">
              <FiInfo style={{ color: 'var(--primary)' }} />
              About Safeguard AI System
            </h3>
          </div>

          <div className="grid-3" style={{ fontSize: '0.88rem' }}>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Application Version</span>
              <div style={{ fontWeight: 700, marginTop: '2px' }}>v2.4.0 (Enterprise Build)</div>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>AI Inference Engine</span>
              <div style={{ fontWeight: 700, marginTop: '2px' }}>YOLOv8x + TensorRT 8.6</div>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Dataset Schema</span>
              <div style={{ fontWeight: 700, marginTop: '2px', color: 'var(--success)' }}>Standalone JSON Layer Active</div>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <button type="submit" className="btn btn-primary btn-lg" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FiSave />
          <span>Save System Settings</span>
        </button>
      </form>
    </div>
  );
};

export default Settings;
