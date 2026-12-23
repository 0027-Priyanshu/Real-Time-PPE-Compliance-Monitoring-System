import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiShield, FiMail, FiLock, FiArrowRight } from 'react-icons/fi';

const Login = () => {
  const [email, setEmail] = useState('admin@safeguard.com');
  const [password, setPassword] = useState('••••••••••••');
  const [rememberMe, setRememberMe] = useState(true);
  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();
    navigate('/');
  };

  return (
    <div className="login-wrapper">
      <div className="login-bg-pattern"></div>
      
      <div className="login-card">
        <div className="login-brand">
          <div className="brand-icon-large">
            <FiShield />
          </div>
          <h1 className="login-title">SAFEGUARD AI</h1>
          <p className="login-subtitle">PPE Compliance Monitoring System</p>
        </div>

        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label className="form-label">Admin Email</label>
            <div className="input-with-icon">
              <FiMail className="input-icon" />
              <input 
                type="email" 
                className="form-control" 
                placeholder="admin@factory.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div className="input-with-icon">
              <FiLock className="input-icon" />
              <input 
                type="password" 
                className="form-control" 
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="remember-row">
            <label className="remember-checkbox">
              <input 
                type="checkbox" 
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>Remember this session</span>
            </label>
            <a href="#forgot" onClick={(e) => e.preventDefault()} style={{ color: 'var(--primary)' }}>Forgot Password?</a>
          </div>

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: '8px' }}>
            <span>Sign In to Console</span>
            <FiArrowRight />
          </button>
        </form>

        <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '0.75rem', color: '#64748B' }}>
          Protected by Enterprise AI Security • v2.4.0
        </div>
      </div>
    </div>
  );
};

export default Login;
