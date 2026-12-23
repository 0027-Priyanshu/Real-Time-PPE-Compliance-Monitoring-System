import React, { useState, useEffect } from 'react';
import { 
  FiBarChart2, 
  FiDownload, 
  FiFileText, 
  FiTrendingUp, 
  FiShield, 
  FiAlertTriangle,
  FiCheckCircle
} from 'react-icons/fi';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import { reportApi } from '../../services/api.js';
import StatCard from '../../components/ui/StatCard';
import Badge from '../../components/ui/Badge';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend);

const Reports = () => {
  const [toastMessage, setToastMessage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({
    totalScansMonth: 0,
    avgCompliance: 100,
    totalViolationsMonth: 0,
    topViolatingPPE: 'None',
  });
  const [monthlyCompliance, setMonthlyCompliance] = useState({
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
    data: [100, 100, 100, 100, 100, 100, 100, 100],
  });
  const [weeklyViolations, setWeeklyViolations] = useState({
    labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
    data: [0, 0, 0, 0],
  });
  const [departmentViolations, setDepartmentViolations] = useState([]);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        setLoading(true);
        const data = await reportApi.getOverview();
        if (data) {
          if (data.summary) setSummary(data.summary);
          if (data.monthlyCompliance) setMonthlyCompliance(data.monthlyCompliance);
          if (data.weeklyViolations) setWeeklyViolations(data.weeklyViolations);
          if (data.departmentViolations) setDepartmentViolations(data.departmentViolations);
        }
      } catch (err) {
        console.error('Error loading reports from Supabase:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  const lineData = {
    labels: monthlyCompliance.labels,
    datasets: [
      {
        label: 'Monthly Compliance Rate (%)',
        data: monthlyCompliance.data,
        borderColor: '#2563EB',
        backgroundColor: 'rgba(37, 99, 235, 0.1)',
        tension: 0.3,
        fill: true,
        pointRadius: 4,
      },
    ],
  };

  const barData = {
    labels: weeklyViolations.labels,
    datasets: [
      {
        label: 'Violations Recorded',
        data: weeklyViolations.data,
        backgroundColor: '#EF4444',
        borderRadius: 6,
      },
    ],
  };

  const handleExport = async (type) => {
    try {
      if (type === 'PDF') {
        await reportApi.exportPdf();
      } else {
        await reportApi.exportExcel();
      }
      setToastMessage(`Exporting ${type} Safety Compliance Report from Supabase...`);
    } catch (err) {
      console.error('Export error:', err);
      setToastMessage(`Exporting ${type} Safety Compliance Report...`);
    }
    setTimeout(() => setToastMessage(null), 3500);
  };

  return (
    <div className="reports-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <FiBarChart2 style={{ color: 'var(--primary)' }} />
            Safety Compliance Analytics & Reports
          </h1>
          <p className="page-subtitle">Executive safety audits, historical trends & data exports from Supabase</p>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-outline" onClick={() => handleExport('PDF')}>
            <FiFileText />
            <span>Export PDF Report</span>
          </button>
          <button className="btn btn-primary" onClick={() => handleExport('Excel / CSV')}>
            <FiDownload />
            <span>Export Excel / CSV</span>
          </button>
        </div>
      </div>

      {toastMessage && (
        <div className="toast toast-success" style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 1000 }}>
          <FiCheckCircle style={{ fontSize: '1.3rem' }} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid-4" style={{ marginBottom: '28px' }}>
        <StatCard 
          title="Total AI Scans" 
          value={summary.totalScansMonth.toLocaleString()} 
          icon={FiShield}
          trend="up"
          trendValue="Database Scans"
          iconBg="#EFF6FF"
          iconColor="#2563EB"
        />
        <StatCard 
          title="Avg Compliance" 
          value={`${summary.avgCompliance}%`} 
          icon={FiTrendingUp}
          trend="up"
          trendValue="Live Rate"
          iconBg="#ECFDF5"
          iconColor="#059669"
        />
        <StatCard 
          title="Total Violations" 
          value={summary.totalViolationsMonth} 
          icon={FiAlertTriangle}
          trend="down"
          trendValue="Incident Count"
          iconBg="#FEF2F2"
          iconColor="#EF4444"
        />
        <StatCard 
          title="Top Non-Compliant Gear" 
          value={summary.topViolatingPPE || 'None'} 
          icon={FiBarChart2}
          trend="down"
          trendValue="Category"
          iconBg="#FEF3C7"
          iconColor="#B45309"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid-2" style={{ marginBottom: '28px' }}>
        {/* Monthly Compliance Line Chart */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Monthly Safety Compliance Trend (%)</h3>
            <Badge variant="success">Year-to-Date</Badge>
          </div>
          <div style={{ height: '280px' }}>
            <Line data={lineData} options={{ maintainAspectRatio: false, scales: { y: { min: 50, max: 100 } } }} />
          </div>
        </div>

        {/* Weekly Violations Bar Chart */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Weekly Violation Volume</h3>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Current Month</span>
          </div>
          <div style={{ height: '280px' }}>
            <Bar data={barData} options={{ maintainAspectRatio: false }} />
          </div>
        </div>
      </div>

      {/* Department Breakdown Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Department Safety Ranking & Compliance Breakdown</h3>
        </div>

        <div className="table-responsive">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Department Name</th>
                <th>Monthly Incident Count</th>
                <th>Overall Compliance Rate</th>
                <th>Risk Rating</th>
              </tr>
            </thead>
            <tbody>
              {departmentViolations.length > 0 ? (
                departmentViolations.map((dept, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: 600 }}>{dept.department}</td>
                    <td>{dept.violations} Incidents</td>
                    <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{dept.compliance}</td>
                    <td>
                      <Badge variant={parseInt(dept.compliance) >= 92 ? 'success' : parseInt(dept.compliance) >= 88 ? 'warning' : 'danger'}>
                        {parseInt(dept.compliance) >= 92 ? 'Low Risk' : parseInt(dept.compliance) >= 88 ? 'Moderate Risk' : 'High Risk'}
                      </Badge>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', padding: '28px', color: 'var(--text-muted)' }}>
                    {loading ? 'Aggregating department reports from Supabase...' : 'No department incidents recorded yet in Supabase.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Reports;
