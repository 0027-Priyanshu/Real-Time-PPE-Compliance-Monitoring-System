import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FiUsers, 
  FiVideo, 
  FiEye, 
  FiShield, 
  FiAlertTriangle, 
  FiCheckCircle, 
  FiUserPlus, 
  FiPlay, 
  FiList 
} from 'react-icons/fi';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title } from 'chart.js';
import { Pie, Bar } from 'react-chartjs-2';

import StatCard from '../../components/ui/StatCard';
import Badge from '../../components/ui/Badge';
import { dashboardApi } from '../../services/api.js';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

const Dashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalEmployees: 0,
    registeredCameras: 0,
    workersDetectedToday: 0,
    safeWorkers: 0,
    unsafeWorkers: 0,
    compliancePercentage: 100,
  });
  const [compliancePieChart, setCompliancePieChart] = useState({
    labels: ['Safe (Full PPE)', 'Unsafe (Missing PPE)'],
    data: [0, 0],
  });
  const [dailyViolationsBarChart, setDailyViolationsBarChart] = useState({
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [
      { label: 'Helmet Violations', data: [0, 0, 0, 0, 0, 0, 0] },
      { label: 'Safety Vest Violations', data: [0, 0, 0, 0, 0, 0, 0] },
      { label: 'Safety Boots Violations', data: [0, 0, 0, 0, 0, 0, 0] },
    ],
  });
  const [recentViolations, setRecentViolations] = useState([]);
  const [cameras, setCameras] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const [overviewRes, violationsRes, camerasRes] = await Promise.allSettled([
          dashboardApi.getOverview(),
          dashboardApi.getRecentViolations(4),
          dashboardApi.getCameraStatus(5),
        ]);

        if (overviewRes.status === 'fulfilled' && overviewRes.value) {
          if (overviewRes.value.stats) setStats(overviewRes.value.stats);
          if (overviewRes.value.compliancePieChart) setCompliancePieChart(overviewRes.value.compliancePieChart);
          if (overviewRes.value.dailyViolationsBarChart) setDailyViolationsBarChart(overviewRes.value.dailyViolationsBarChart);
        }

        if (violationsRes.status === 'fulfilled' && Array.isArray(violationsRes.value)) {
          setRecentViolations(violationsRes.value);
        }

        if (camerasRes.status === 'fulfilled' && Array.isArray(camerasRes.value)) {
          setCameras(camerasRes.value);
        }
      } catch (err) {
        console.error('Error fetching dashboard from Supabase:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const pieData = {
    labels: compliancePieChart.labels,
    datasets: [
      {
        data: compliancePieChart.data[0] === 0 && compliancePieChart.data[1] === 0 ? [1, 0] : compliancePieChart.data,
        backgroundColor: ['#10B981', '#EF4444'],
        borderWidth: 2,
        borderColor: '#FFFFFF',
      },
    ],
  };

  const barData = {
    labels: dailyViolationsBarChart.labels,
    datasets: dailyViolationsBarChart.datasets.map((ds, i) => ({
      label: ds.label,
      data: ds.data,
      backgroundColor: i === 0 ? '#EF4444' : i === 1 ? '#F59E0B' : '#3B82F6',
      borderRadius: 4,
    })),
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' },
    },
    scales: {
      x: { grid: { display: false } },
      y: { grid: { color: '#E2E8F0' }, beginAtZero: true },
    },
  };

  return (
    <div className="dashboard-page">
      {/* Page Header with Quick Action Buttons */}
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <FiShield style={{ color: 'var(--primary)' }} />
            Safety Operations Center
          </h1>
          <p className="page-subtitle">Real-time PPE Compliance Analytics & Camera Overview</p>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-outline" onClick={() => navigate('/register-employee')}>
            <FiUserPlus />
            <span>Register Employee</span>
          </button>
          <button className="btn btn-outline" onClick={() => navigate('/violations')}>
            <FiList />
            <span>View Violations</span>
          </button>
          <button className="btn btn-primary" onClick={() => navigate('/monitoring')}>
            <FiPlay />
            <span>Start Monitoring</span>
          </button>
        </div>
      </div>

      {/* 6 Dashboard Stats Grid */}
      <div className="grid-6" style={{ marginBottom: '28px' }}>
        <StatCard 
          title="Total Employees" 
          value={stats.totalEmployees} 
          icon={FiUsers} 
          trend="up" 
          trendValue="In Supabase"
          iconBg="#EFF6FF"
          iconColor="#2563EB"
        />
        <StatCard 
          title="Registered Cameras" 
          value={stats.registeredCameras} 
          icon={FiVideo} 
          trend="up" 
          trendValue="In Supabase"
          iconBg="#F0FDF4"
          iconColor="#10B981"
        />
        <StatCard 
          title="Workers Detected" 
          value={stats.workersDetectedToday} 
          icon={FiEye} 
          trend="up" 
          trendValue="Today"
          iconBg="#F5F3FF"
          iconColor="#8B5CF6"
        />
        <StatCard 
          title="Safe Workers" 
          value={stats.safeWorkers} 
          icon={FiCheckCircle} 
          trend="up" 
          trendValue="Full PPE"
          iconBg="#ECFDF5"
          iconColor="#059669"
        />
        <StatCard 
          title="Unsafe Workers" 
          value={stats.unsafeWorkers} 
          icon={FiAlertTriangle} 
          trend="down" 
          trendValue="Violations"
          iconBg="#FEF2F2"
          iconColor="#EF4444"
        />
        <StatCard 
          title="Compliance Rate" 
          value={`${stats.compliancePercentage}%`} 
          icon={FiShield} 
          trend="up" 
          trendValue="Active Rate"
          iconBg="#DBEAFE"
          iconColor="#1D4ED8"
        />
      </div>

      {/* Charts Section */}
      <div className="grid-3" style={{ marginBottom: '28px' }}>
        {/* Compliance Pie Chart */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Compliance Breakdown</h3>
            <Badge variant="success">Live Database</Badge>
          </div>
          <div style={{ height: '260px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Pie data={pieData} options={{ maintainAspectRatio: false }} />
          </div>
        </div>

        {/* Daily Violation Bar Chart */}
        <div className="card" style={{ gridColumn: 'span 2' }}>
          <div className="card-header">
            <h3 className="card-title">Daily PPE Violations by Category</h3>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Past 7 Days</span>
          </div>
          <div style={{ height: '260px' }}>
            <Bar data={barData} options={barOptions} />
          </div>
        </div>
      </div>

      {/* Bottom Grid: Recent Violations & Camera Status */}
      <div className="grid-3">
        {/* Recent Activity / Violations */}
        <div className="card" style={{ gridColumn: 'span 2' }}>
          <div className="card-header">
            <h3 className="card-title">Recent PPE Violations</h3>
            <button className="btn btn-outline btn-sm" onClick={() => navigate('/violations')}>
              View All Log
            </button>
          </div>
          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Violation ID</th>
                  <th>Worker</th>
                  <th>Missing PPE</th>
                  <th>Severity</th>
                  <th>Timestamp</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentViolations.length > 0 ? (
                  recentViolations.map((vio) => (
                    <tr key={vio.id}>
                      <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{vio.id}</td>
                      <td>
                        <div>
                          <div style={{ fontWeight: 600 }}>{vio.employee_name || vio.employeeName || 'Worker'}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{vio.department_name || vio.department || 'Plant'}</div>
                        </div>
                      </td>
                      <td>
                        <span style={{ 
                          background: '#FEE2E2', 
                          color: '#991B1B', 
                          padding: '2px 6px', 
                          borderRadius: '4px', 
                          fontSize: '0.75rem',
                          fontWeight: 600 
                        }}>
                          {vio.ppe_name || vio.missingPPE || 'Safety Gear'}
                        </span>
                      </td>
                      <td>
                        <Badge variant={vio.severity === 'High' ? 'danger' : vio.severity === 'Medium' ? 'warning' : 'secondary'}>
                          {vio.severity || 'Medium'}
                        </Badge>
                      </td>
                      <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {vio.created_at ? new Date(vio.created_at).toLocaleString() : 'Recent'}
                      </td>
                      <td>
                        <Badge variant={vio.status === 'Open' ? 'danger' : vio.status === 'Pending' ? 'warning' : 'success'}>
                          {vio.status || 'Open'}
                        </Badge>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                      {loading ? 'Loading live database records...' : 'No violations recorded yet. All workers compliant!'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Camera Status Summary */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Camera Feed Status</h3>
            <button className="btn btn-outline btn-sm" onClick={() => navigate('/cameras')}>
              Manage
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {cameras.length > 0 ? (
              cameras.map((cam) => (
                <div key={cam.id} style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 14px',
                  borderRadius: 'var(--border-radius-sm)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-color)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <FiVideo style={{ color: cam.status === 'Online' ? 'var(--success)' : 'var(--danger)' }} />
                    <div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{cam.name}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{cam.zone_name || cam.location_notes || 'IP Stream'}</div>
                    </div>
                  </div>
                  <Badge variant={cam.status === 'Online' ? 'success' : cam.status === 'Maintenance' ? 'warning' : 'danger'}>
                    {cam.status || 'Online'}
                  </Badge>
                </div>
              ))
            ) : (
              <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                {loading ? 'Loading cameras...' : 'No cameras registered yet in Supabase.'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
