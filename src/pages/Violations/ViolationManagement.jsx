import React, { useState, useEffect } from 'react';
import { 
  FiAlertTriangle, 
  FiSearch, 
  FiFilter, 
  FiEye, 
  FiCheckCircle, 
  FiTrash2, 
  FiShieldOff
} from 'react-icons/fi';
import { violationApi } from '../../services/api.js';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';

const ViolationManagement = () => {
  const [violations, setViolations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');

  // Modal states
  const [detailModal, setDetailModal] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const loadViolations = async () => {
    try {
      setLoading(true);
      const data = await violationApi.getAll();
      if (Array.isArray(data)) {
        const formatted = data.map((v, idx) => ({
          id: v.id,
          displayId: `VIO-${String(idx + 1).padStart(4, '0')}`,
          employeeId: v.employee_code || v.employee_id || '—',
          employeeName: v.employee_name || 'Worker',
          department: v.department_name || 'General',
          location: v.zone_name || 'Plant Zone',
          camera: v.camera_name || 'Camera Feed',
          missingPPE: v.ppe_name ? [v.ppe_name] : Array.isArray(v.missing_ppe) ? v.missing_ppe : ['Protective Equipment'],
          severity: v.severity || 'Medium',
          status: v.status || 'Open',
          timestamp: v.created_at ? new Date(v.created_at).toLocaleString() : 'Just now',
          snapshot: v.snapshotUrl || v.snapshot_storage_path || 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?auto=format&fit=crop&q=80&w=400',
        }));
        setViolations(formatted);
      }
    } catch (err) {
      console.error('Error loading violations from Supabase:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadViolations();
    const interval = setInterval(() => {
      // Quiet background polling so new violations appear live on screen
      violationApi.getAll().then((data) => {
        if (Array.isArray(data)) {
          const formatted = data.map((v, idx) => ({
            id: v.id,
            displayId: `VIO-${String(idx + 1).padStart(4, '0')}`,
            employeeId: v.employee_code || v.employee_id || '—',
            employeeName: v.employee_name || 'Worker',
            department: v.department_name || 'General',
            location: v.zone_name || 'Plant Zone',
            camera: v.camera_name || 'Camera Feed',
            missingPPE: v.ppe_name ? [v.ppe_name] : Array.isArray(v.missing_ppe) ? v.missing_ppe : ['Protective Equipment'],
            severity: v.severity || 'Medium',
            status: v.status || 'Open',
            timestamp: v.created_at ? new Date(v.created_at).toLocaleString() : 'Just now',
            snapshot: v.snapshotUrl || v.snapshot_storage_path || 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?auto=format&fit=crop&q=80&w=400',
          }));
          setViolations(formatted);
        }
      }).catch(() => {});
    }, 3500);

    return () => clearInterval(interval);
  }, []);

  const filteredViolations = violations.filter((v) => {
    const matchesSearch = v.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          v.displayId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          v.employeeId.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSeverity = selectedSeverity === 'All' || v.severity === selectedSeverity;
    const matchesStatus = selectedStatus === 'All' || v.status === selectedStatus;
    return matchesSearch && matchesSeverity && matchesStatus;
  });

  const handleResolve = async (id) => {
    try {
      await violationApi.resolve(id);
      await loadViolations();
      if (detailModal && detailModal.id === id) {
        setDetailModal({ ...detailModal, status: 'Resolved' });
      }
    } catch (err) {
      console.error('Error resolving violation in Supabase:', err);
    }
  };

  const handleDelete = async () => {
    if (deleteId) {
      try {
        await violationApi.delete(deleteId);
        await loadViolations();
      } catch (err) {
        console.error('Error deleting violation from Supabase:', err);
      }
    }
    setDeleteId(null);
  };

  return (
    <div className="violation-management-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <FiAlertTriangle style={{ color: 'var(--danger)' }} />
            PPE Incident & Violation Management
          </h1>
          <p className="page-subtitle">Historical audit trail of safety non-compliance & resolution workflow in Supabase</p>
        </div>
      </div>

      {/* Filter and Search Section */}
      <div className="card" style={{ marginBottom: '24px', padding: '16px 20px' }}>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="input-with-icon" style={{ flex: 1, minWidth: '240px' }}>
            <FiSearch className="input-icon" />
            <input 
              type="text" 
              className="form-control" 
              placeholder="Search by worker name, ID..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FiFilter style={{ color: 'var(--text-muted)' }} />
            <select 
              className="form-control" 
              style={{ width: '160px' }}
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(e.target.value)}
            >
              <option value="All">All Severities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <select 
              className="form-control" 
              style={{ width: '160px' }}
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Open">Open</option>
              <option value="Pending">Pending</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>
        </div>
      </div>

      {/* Violations Table */}
      <div className="table-responsive">
        <table className="custom-table">
          <thead>
            <tr>
              <th>Violation ID</th>
              <th>AI Snapshot</th>
              <th>Employee</th>
              <th>Location & Camera</th>
              <th>Missing PPE</th>
              <th>Severity</th>
              <th>Timestamp</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredViolations.length > 0 ? (
              filteredViolations.map((v) => (
                <tr key={v.id}>
                  <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{v.displayId}</td>
                  <td>
                    <img 
                      src={v.snapshot} 
                      alt="AI Frame Snapshot" 
                      style={{ width: '60px', height: '40px', objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--border-color)', cursor: 'pointer' }}
                      onClick={() => setDetailModal(v)}
                    />
                  </td>
                  <td>
                    <div>
                      <div style={{ fontWeight: 600 }}>{v.employeeName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{v.employeeId} • {v.department}</div>
                    </div>
                  </td>
                  <td>
                    <div style={{ fontSize: '0.85rem' }}>{v.location}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{v.camera}</div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                      {v.missingPPE.map((ppe, i) => (
                        <span key={i} style={{ 
                          background: '#FEE2E2', 
                          color: '#991B1B', 
                          padding: '2px 6px', 
                          borderRadius: '4px', 
                          fontSize: '0.72rem',
                          fontWeight: 700 
                        }}>
                          {ppe}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <Badge variant={v.severity === 'High' ? 'danger' : v.severity === 'Medium' ? 'warning' : 'secondary'}>
                      {v.severity}
                    </Badge>
                  </td>
                  <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{v.timestamp}</td>
                  <td>
                    <Badge variant={v.status === 'Open' ? 'danger' : v.status === 'Pending' ? 'warning' : 'success'}>
                      {v.status}
                    </Badge>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button className="btn-icon btn-outline" title="View Snapshot Detail" onClick={() => setDetailModal(v)}>
                        <FiEye style={{ color: 'var(--primary)' }} />
                      </button>
                      {v.status !== 'Resolved' && (
                        <button className="btn-icon btn-outline" title="Mark as Resolved" onClick={() => handleResolve(v.id)}>
                          <FiCheckCircle style={{ color: 'var(--success)' }} />
                        </button>
                      )}
                      <button className="btn-icon btn-outline" title="Delete Violation Record" onClick={() => setDeleteId(v.id)}>
                        <FiTrash2 style={{ color: 'var(--danger)' }} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="9" style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                  {loading ? 'Loading violation logs from Supabase...' : 'No violation incidents recorded yet. All plant personnel are compliant!'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* DETAIL MODAL */}
      <Modal
        isOpen={!!detailModal}
        onClose={() => setDetailModal(null)}
        title={`Violation Details: ${detailModal?.displayId}`}
        footer={
          <>
            {detailModal?.status !== 'Resolved' && (
              <button className="btn btn-success" onClick={() => handleResolve(detailModal.id)}>
                <FiCheckCircle /> Mark Resolved
              </button>
            )}
            <button className="btn btn-secondary" onClick={() => setDetailModal(null)}>Close</button>
          </>
        }
      >
        {detailModal && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ position: 'relative', borderRadius: 'var(--border-radius)', overflow: 'hidden' }}>
              <img 
                src={detailModal.snapshot} 
                alt="AI Frame Snapshot" 
                style={{ width: '100%', maxHeight: '280px', objectFit: 'cover' }}
              />
              <div style={{
                position: 'absolute',
                top: '12px',
                right: '12px',
                background: 'rgba(239, 68, 68, 0.9)',
                color: '#FFFFFF',
                padding: '4px 10px',
                borderRadius: '4px',
                fontSize: '0.75rem',
                fontWeight: 700
              }}>
                AI Frame Capture • {detailModal.severity} Severity
              </div>
            </div>

            <div className="grid-2">
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Worker Name</span>
                <h4 style={{ fontSize: '1rem', fontWeight: 700 }}>{detailModal.employeeName} ({detailModal.employeeId})</h4>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Department: {detailModal.department}</div>
              </div>

              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Event Timestamp & Location</span>
                <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{detailModal.timestamp}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{detailModal.location} ({detailModal.camera})</div>
              </div>
            </div>

            <div style={{ padding: '12px', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 'var(--border-radius-sm)' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#991B1B', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <FiShieldOff /> Missing Protective Equipment Identified:
              </span>
              <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                {detailModal.missingPPE.map((ppe, idx) => (
                  <Badge key={idx} variant="danger">{ppe}</Badge>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* DELETE MODAL */}
      <Modal
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="Delete Violation Record"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setDeleteId(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={handleDelete}>Delete Permanently</button>
          </>
        }
      >
        <p>Are you sure you want to delete this incident log from Supabase?</p>
      </Modal>
    </div>
  );
};

export default ViolationManagement;
