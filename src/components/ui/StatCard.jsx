import React from 'react';
import { FiTrendingUp, FiTrendingDown } from 'react-icons/fi';

const StatCard = ({ title, value, icon: Icon, trend, trendValue, iconBg, iconColor }) => {
  return (
    <div className="stat-card">
      <div className="stat-card-info">
        <span className="stat-title">{title}</span>
        <span className="stat-value">{value}</span>
        {trendValue && (
          <div className={`stat-meta ${trend === 'up' ? 'up' : 'down'}`}>
            {trend === 'up' ? <FiTrendingUp /> : <FiTrendingDown />}
            <span>{trendValue}</span>
          </div>
        )}
      </div>
      <div 
        className="stat-card-icon"
        style={{ 
          backgroundColor: iconBg || 'var(--primary-light)', 
          color: iconColor || 'var(--primary)' 
        }}
      >
        {Icon && <Icon />}
      </div>
    </div>
  );
};

export default StatCard;
