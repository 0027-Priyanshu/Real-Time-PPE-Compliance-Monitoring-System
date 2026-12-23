import React from 'react';

const Badge = ({ children, variant = 'secondary', showDot = true }) => {
  return (
    <span className={`badge badge-${variant}`}>
      {showDot && <span className="badge-dot" />}
      {children}
    </span>
  );
};

export default Badge;
