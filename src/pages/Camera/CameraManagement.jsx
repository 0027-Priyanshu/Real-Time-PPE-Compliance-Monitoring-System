import React, { useState, useEffect } from 'react';
import { FiVideo, FiPlus, FiEdit2, FiTrash2, FiActivity, FiServer, FiWifi } from 'react-icons/fi';
import { cameraApi, zoneApi } from '../../services/api.js';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';

const CameraManagement = () => {
  const [cameras, setCameras] = useState([]);
  const [zonesList, setZonesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editCamera, setEditCamera] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const [newCam, setNewCam] = useState({
    name: '',
    location: '',
    zone_id: '',
    type: 'PTZ 4K Dome',
    ipAddress: '',
    status: 'Online'
  });

  const loadCameras = async () => {
    try {
      setLoading(true);
      const [camsRes, zonesRes] = await Promise.allSettled([
        cameraApi.getAll(),
        zoneApi.getAll(),
      ]);

      if (camsRes.status === 'fulfilled' && Array.isArray(camsRes.value)) {
        const formatted = camsRes.value.map((cam, idx) => ({
          id: cam.id,
          displayId: `CAM-${String(idx + 1).padStart(2, '0')}`,
          name: cam.name,
          location: cam.zone_name || cam.location_notes || 'General Area',
          zone_id: cam.zone_id,
          type: cam.camera_type || cam.type || 'PTZ 4K Dome',
          ipAddress: cam.ip_address || cam.masked_rtsp_url || cam.rtsp_url || 'rtsp://camera-stream',
          resolution: '1920x1080',
          fps: 30,
          status: cam.status || 'Online',
        }));
        setCameras(formatted);
      }

      if (zonesRes.status === 'fulfilled' && Array.isArray(zonesRes.value)) {
        setZonesList(zonesRes.value);
      }
    } catch (err) {
      console.error('Error loading cameras from Supabase:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCameras();
  }, []);

  const handleAddCamera = async (e) => {
    e.preventDefault();
    const rawInput = (newCam.ipAddress || '').trim();
    let parsedUrl = rawInput;
    if (rawInput === '0' || rawInput.toLowerCase() === 'webcam') {
      parsedUrl = '0';
    } else if (rawInput === '1' || rawInput === '2' || rawInput === '3') {
      parsedUrl = rawInput;
    } else if (rawInput.startsWith('http://') || rawInput.startsWith('https://') || rawInput.startsWith('rtsp://')) {
      parsedUrl = rawInput;
    } else if (rawInput) {
      parsedUrl = rawInput.includes(':') ? `rtsp://${rawInput}` : `rtsp://${rawInput}:554/live`;
    }

    try {
      await cameraApi.create({
        name: newCam.name,
        camera_type: newCam.type,
        ip_address: rawInput,
        zone_id: newCam.zone_id || null,
        location_notes: newCam.location,
        rtsp_url: parsedUrl,
        status: newCam.status,
      });
      await loadCameras();
      setIsAddModalOpen(false);
      setNewCam({ name: '', location: '', zone_id: '', type: 'PTZ 4K Dome', ipAddress: '', status: 'Online' });
    } catch (err) {
      console.error('Error creating camera in Supabase:', err);
      alert('Failed to register camera: ' + err.message);
    }
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    if (editCamera?.id) {
      try {
        await cameraApi.update(editCamera.id, {
          name: editCamera.name,
          status: editCamera.status,
        });
        await loadCameras();
      } catch (err) {
        console.error('Error updating camera:', err);
      }
    }
    setEditCamera(null);
  };

  const handleDelete = async () => {
    if (deleteId) {
      try {
        await cameraApi.delete(deleteId);
        await loadCameras();
      } catch (err) {
        console.error('Error deleting camera from Supabase:', err);
      }
    }
    setDeleteId(null);
  };

  return (
    <div className="camera-management-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <FiVideo style={{ color: 'var(--primary)' }} />
            Camera Fleet Management
          </h1>
          <p className="page-subtitle">Configure enterprise IP camera streams & RTSP channels in Supabase</p>
        </div>

        <button className="btn btn-primary" onClick={() => setIsAddModalOpen(true)}>
          <FiPlus />
          <span>Add New Camera</span>
        </button>
      </div>

      {/* Overview Cards */}
      <div className="grid-3" style={{ marginBottom: '24px' }}>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#ECFDF5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem' }}>
            <FiWifi />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>ONLINE CAMERAS</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>
              {cameras.filter(c => c.status === 'Online').length} / {cameras.length}
            </div>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#FEF3C7', color: '#B45309', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem' }}>
            <FiActivity />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>IN MAINTENANCE</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>
              {cameras.filter(c => c.status === 'Maintenance').length}
            </div>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#EFF6FF', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem' }}>
            <FiServer />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>TOTAL CAMERAS</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{cameras.length}</div>
          </div>
        </div>
      </div>

      {/* Camera Table */}
      <div className="table-responsive">
        <table className="custom-table">
          <thead>
            <tr>
              <th>Camera ID</th>
              <th>Camera Name</th>
              <th>Location / Notes</th>
              <th>Camera Type</th>
              <th>RTSP Stream</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {cameras.length > 0 ? (
              cameras.map((cam) => (
                <tr key={cam.id}>
                  <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{cam.displayId}</td>
                  <td style={{ fontWeight: 600 }}>{cam.name}</td>
                  <td>{cam.location}</td>
                  <td>{cam.type}</td>
                  <td style={{ fontFamily: 'monospace', color: 'var(--text-muted)', fontSize: '0.8rem' }}>{cam.ipAddress}</td>
                  <td>
                    <Badge variant={cam.status === 'Online' ? 'success' : cam.status === 'Maintenance' ? 'warning' : 'danger'}>
                      {cam.status}
                    </Badge>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button className="btn-icon btn-outline" title="Edit Camera" onClick={() => setEditCamera(cam)}>
                        <FiEdit2 style={{ color: 'var(--warning)' }} />
                      </button>
                      <button className="btn-icon btn-outline" title="Delete Camera" onClick={() => setDeleteId(cam.id)}>
                        <FiTrash2 style={{ color: 'var(--danger)' }} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                  {loading ? 'Loading cameras from Supabase...' : 'No cameras found in database. Click "+ Add New Camera" to register one!'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* ADD CAMERA MODAL */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Register New IP Camera"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setIsAddModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleAddCamera}>Add Camera Feed</button>
          </>
        }
      >
        <form onSubmit={handleAddCamera}>
          <div className="form-group">
            <label className="form-label">Camera Name *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Warehouse Bay 4 North"
              value={newCam.name}
              onChange={(e) => setNewCam({ ...newCam, name: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Location Notes *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Fabrication Yard - Gate 2"
              value={newCam.location}
              onChange={(e) => setNewCam({ ...newCam, location: e.target.value })}
              required
            />
          </div>
          {zonesList.length > 0 && (
            <div className="form-group">
              <label className="form-label">Assigned Plant Zone (Optional)</label>
              <select
                className="form-control"
                value={newCam.zone_id}
                onChange={(e) => setNewCam({ ...newCam, zone_id: e.target.value })}
              >
                <option value="">No Zone Assigned (General)</option>
                {zonesList.map((z) => (
                  <option key={z.id} value={z.id}>{z.name} ({z.department_name || 'General'})</option>
                ))}
              </select>
            </div>
          )}
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Camera Type</label>
              <select
                className="form-control"
                value={newCam.type}
                onChange={(e) => setNewCam({ ...newCam, type: e.target.value })}
              >
                <option value="PTZ 4K Dome">PTZ 4K Dome</option>
                <option value="Fixed Thermal AI">Fixed Thermal AI</option>
                <option value="Wide Angle 4K">Wide Angle 4K</option>
                <option value="IR Night Vision">IR Night Vision</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Phone / RTSP / Camera Source *</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. 1 (Phone USB) or http://192.168.1.X:8080/video"
                value={newCam.ipAddress}
                onChange={(e) => setNewCam({ ...newCam, ipAddress: e.target.value })}
                required
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* EDIT MODAL */}
      <Modal
        isOpen={!!editCamera}
        onClose={() => setEditCamera(null)}
        title="Edit Camera Configuration"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setEditCamera(null)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleEditSave}>Save Settings</button>
          </>
        }
      >
        {editCamera && (
          <form onSubmit={handleEditSave}>
            <div className="form-group">
              <label className="form-label">Camera Name</label>
              <input
                type="text"
                className="form-control"
                value={editCamera.name}
                onChange={(e) => setEditCamera({ ...editCamera, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-control"
                value={editCamera.status}
                onChange={(e) => setEditCamera({ ...editCamera, status: e.target.value })}
              >
                <option value="Online">Online</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Offline">Offline</option>
              </select>
            </div>
          </form>
        )}
      </Modal>

      {/* DELETE MODAL */}
      <Modal
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="Delete Camera Configuration"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setDeleteId(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={handleDelete}>Remove Camera</button>
          </>
        }
      >
        <p>Are you sure you want to remove this camera from Supabase? AI monitoring on this feed will be disconnected.</p>
      </Modal>
    </div>
  );
};

export default CameraManagement;
