import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  FiGrid, 
  FiUsers, 
  FiUserPlus, 
  FiVideo, 
  FiEye, 
  FiAlertTriangle, 
  FiBarChart2, 
  FiSettings, 
  FiLogOut,
  FiShield,
  FiMapPin
} from 'react-icons/fi';

const Sidebar = ({ isMobileOpen, setIsMobileOpen }) => {
  const navigate = useNavigate();

  const handleLogout = () => {
    navigate('/login');
  };

  const navItems = [
    { path: '/', label: 'Dashboard', icon: <FiGrid /> },
    { path: '/employees', label: 'Employees', icon: <FiUsers /> },
    { path: '/cameras', label: 'Camera Management', icon: <FiVideo /> },
    { path: '/plant-zones', label: 'Plant & Zones', icon: <FiMapPin /> },
    { path: '/monitoring', label: 'Live Monitoring', icon: <FiEye /> },
    { path: '/violations', label: 'Violations', icon: <FiAlertTriangle /> },
    { path: '/reports', label: 'Reports', icon: <FiBarChart2 /> },
    { path: '/settings', label: 'Settings', icon: <FiSettings /> },
  ];

  return (
    <aside className={`sidebar ${isMobileOpen ? 'open' : ''}`}>
      <div className="sidebar-brand">
        <div className="sidebar-logo">
          <FiShield />
        </div>
        <div className="brand-text">
          <h2>SAFEGUARD AI</h2>
          <span>PPE MONITORING</span>
        </div>
      </div>

      <div className="sidebar-menu">
        <div className="menu-label">Navigation</div>
        <nav className="nav-list">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setIsMobileOpen(false)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="sidebar-footer">
        <button className="logout-btn" onClick={handleLogout}>
          <span className="nav-icon"><FiLogOut /></span>
          <span className="nav-label">Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
