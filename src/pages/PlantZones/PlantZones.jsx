import React, { useState, useEffect } from 'react';
import { 
  FiMapPin, 
  FiPlus, 
  FiEdit2, 
  FiTrash2, 
  FiShield, 
  FiBriefcase, 
  FiCheckCircle, 
  FiAlertCircle, 
  FiRefreshCw, 
  FiSearch, 
  FiSliders,
  FiCheckSquare,
  FiSquare,
  FiAlertTriangle
} from 'react-icons/fi';
import { departmentApi, zoneApi, ppeApi } from '../../services/api.js';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';

const PlantZones = () => {
  // Navigation tabs: 'zones' | 'departments' | 'ppe'
  const [activeTab, setActiveTab] = useState('zones');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Core data states
  const [departments, setDepartments] = useState([]);
  const [zones, setZones] = useState([]);
  const [ppeItems, setPpeItems] = useState([]);
  const [zonePpeMap, setZonePpeMap] = useState({}); // { [zoneId]: Array<ppe_item> }

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');

  // Modal states
  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [deptForm, setDeptForm] = useState({ id: null, name: '' });

  const [isZoneModalOpen, setIsZoneModalOpen] = useState(false);
  const [zoneForm, setZoneForm] = useState({ id: null, name: '', department_id: '', risk_level: 'Low' });

  const [isPpeItemModalOpen, setIsPpeItemModalOpen] = useState(false);
  const [ppeItemName, setPpeItemName] = useState('');

  const [configurePpeZone, setConfigurePpeZone] = useState(null);
  const [selectedPpeIds, setSelectedPpeIds] = useState([]);
  const [isSavingPpe, setIsSavingPpe] = useState(false);

  const [deleteModal, setDeleteModal] = useState({ isOpen: false, type: null, item: null });
  const [isDeleting, setIsDeleting] = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Load all master data
  const loadData = async () => {
    try {
      setLoading(true);
      const [deptRes, zoneRes, ppeRes] = await Promise.allSettled([
        departmentApi.getAll(),
        zoneApi.getAll(),
        ppeApi.getAll(),
      ]);

      const loadedDepts = deptRes.status === 'fulfilled' && Array.isArray(deptRes.value) ? deptRes.value : [];
      const loadedZones = zoneRes.status === 'fulfilled' && Array.isArray(zoneRes.value) ? zoneRes.value : [];
      const loadedPpe = ppeRes.status === 'fulfilled' && Array.isArray(ppeRes.value) ? ppeRes.value : [];

      setDepartments(loadedDepts);
      setZones(loadedZones);
      setPpeItems(loadedPpe);

      // Load PPE requirements for each zone
      const ppeMap = {};
      await Promise.allSettled(
        loadedZones.map(async (z) => {
          try {
            const reqs = await zoneApi.getZonePpe(z.id);
            ppeMap[z.id] = Array.isArray(reqs) ? reqs : [];
          } catch {
            ppeMap[z.id] = [];
          }
        })
      );
      setZonePpeMap(ppeMap);
    } catch (err) {
      console.error('Failed to load plant data:', err);
      showToast('Could not load plant and zone data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // ----------------------------------------------------
  // Department Handlers
  // ----------------------------------------------------
  const handleSaveDept = async (e) => {
    e.preventDefault();
    if (!deptForm.name.trim()) return;

    try {
      if (deptForm.id) {
        await departmentApi.update(deptForm.id, { name: deptForm.name.trim() });
        showToast(`Department "${deptForm.name}" updated successfully.`);
      } else {
        await departmentApi.create({ name: deptForm.name.trim() });
        showToast(`Department "${deptForm.name}" created successfully.`);
      }
      setIsDeptModalOpen(false);
      setDeptForm({ id: null, name: '' });
      await loadData();
    } catch (err) {
      console.error('Error saving department:', err);
      showToast(err.message || 'Failed to save department.', 'error');
    }
  };

  // ----------------------------------------------------
  // Zone Handlers
  // ----------------------------------------------------
  const handleSaveZone = async (e) => {
    e.preventDefault();
    if (!zoneForm.name.trim() || !zoneForm.department_id) {
      showToast('Zone name and parent department are required.', 'error');
      return;
    }

    try {
      if (zoneForm.id) {
        await zoneApi.update(zoneForm.id, {
          name: zoneForm.name.trim(),
          department_id: zoneForm.department_id,
          risk_level: zoneForm.risk_level,
        });
        showToast(`Zone "${zoneForm.name}" updated successfully.`);
      } else {
        await zoneApi.create({
          name: zoneForm.name.trim(),
          department_id: zoneForm.department_id,
          risk_level: zoneForm.risk_level,
        });
        showToast(`Zone "${zoneForm.name}" created successfully.`);
      }
      setIsZoneModalOpen(false);
      setZoneForm({ id: null, name: '', department_id: '', risk_level: 'Low' });
      await loadData();
    } catch (err) {
      console.error('Error saving zone:', err);
      showToast(err.message || 'Failed to save plant zone.', 'error');
    }
  };

  // ----------------------------------------------------
  // PPE Master Item Handlers
  // ----------------------------------------------------
  const handleSavePpeItem = async (e) => {
    e.preventDefault();
    if (!ppeItemName.trim()) return;

    try {
      await ppeApi.create({ name: ppeItemName.trim() });
      showToast(`PPE item "${ppeItemName}" added to catalog.`);
      setIsPpeItemModalOpen(false);
      setPpeItemName('');
      await loadData();
    } catch (err) {
      console.error('Error saving PPE item:', err);
      showToast(err.message || 'Failed to create PPE item.', 'error');
    }
  };

  // ----------------------------------------------------
  // Zone PPE Requirements Configuration
  // ----------------------------------------------------
  const openConfigurePpe = (zone) => {
    setConfigurePpeZone(zone);
    const existingReqs = zonePpeMap[zone.id] || [];
    const ids = existingReqs.map((r) => r.ppe_item_id);
    setSelectedPpeIds(ids);
  };

  const togglePpeSelection = (ppeId) => {
    setSelectedPpeIds((prev) =>
      prev.includes(ppeId) ? prev.filter((id) => id !== ppeId) : [...prev, ppeId]
    );
  };

  const handleSaveZonePpeRequirements = async () => {
    if (!configurePpeZone) return;
    setIsSavingPpe(true);

    try {
      await ppeApi.updateZoneRequirements(configurePpeZone.id, selectedPpeIds);
      showToast(`PPE rules for "${configurePpeZone.name}" updated.`);
      setConfigurePpeZone(null);
      await loadData();
    } catch (err) {
      console.error('Error updating zone PPE requirements:', err);
      showToast(err.message || 'Failed to update zone PPE rules.', 'error');
    } finally {
      setIsSavingPpe(false);
    }
  };

  // ----------------------------------------------------
  // Universal Deletion Handler
  // ----------------------------------------------------
  const handleConfirmDelete = async () => {
    const { type, item } = deleteModal;
    if (!item) return;
    setIsDeleting(true);

    try {
      if (type === 'department') {
        await departmentApi.delete(item.id);
        showToast(`Department "${item.name}" deleted.`);
      } else if (type === 'zone') {
        await zoneApi.delete(item.id);
        showToast(`Zone "${item.name}" deleted.`);
      } else if (type === 'ppe') {
        await ppeApi.delete(item.id);
        showToast(`PPE Item "${item.name}" removed from catalog.`);
      }
      setDeleteModal({ isOpen: false, type: null, item: null });
      await loadData();
    } catch (err) {
      console.error(`Error deleting ${type}:`, err);
      showToast(err.message || `Failed to delete ${type}.`, 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  // Filtered lists
  const filteredZones = zones.filter((z) => {
    const matchesSearch = z.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (z.department_name || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDept = deptFilter === 'All' || z.department_id === deptFilter;
    return matchesSearch && matchesDept;
  });

  const filteredDepts = departments.filter((d) =>
    d.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredPpe = ppeItems.filter((p) =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="plant-zones-page">
      {/* Toast notification */}
      {toast && (
        <div 
          className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}
          style={{ position: 'fixed', top: '90px', right: '32px', zIndex: 9999 }}
        >
          {toast.type === 'error' ? (
            <FiAlertCircle style={{ fontSize: '1.4rem', color: '#EF4444' }} />
          ) : (
            <FiCheckCircle style={{ fontSize: '1.4rem', color: '#10B981' }} />
          )}
          <div>
            <strong>{toast.type === 'error' ? 'Action Failed' : 'Success'}</strong>
            <div style={{ fontSize: '0.85rem' }}>{toast.message}</div>
          </div>
        </div>
      )}

      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <FiMapPin style={{ color: 'var(--primary)' }} />
            Plant & Zone Management
          </h1>
          <p className="page-subtitle">
            Configure enterprise departments, factory zones, risk profiles, and mandatory PPE compliance requirements
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button className="btn btn-outline" onClick={loadData} disabled={loading}>
            <FiRefreshCw className={loading ? 'spinning' : ''} />
            <span>Refresh</span>
          </button>

          {activeTab === 'zones' && (
            <button 
              className="btn btn-primary" 
              onClick={() => {
                if (departments.length === 0) {
                  showToast('Please add at least one Department first before creating a Zone.', 'error');
                  setActiveTab('departments');
                  setIsDeptModalOpen(true);
                  return;
                }
                setZoneForm({ id: null, name: '', department_id: departments[0]?.id || '', risk_level: 'Low' });
                setIsZoneModalOpen(true);
              }}
            >
              <FiPlus />
              <span>Add Plant Zone</span>
            </button>
          )}

          {activeTab === 'departments' && (
            <button 
              className="btn btn-primary" 
              onClick={() => {
                setDeptForm({ id: null, name: '' });
                setIsDeptModalOpen(true);
              }}
            >
              <FiPlus />
              <span>Add Department</span>
            </button>
          )}

          {activeTab === 'ppe' && (
            <button 
              className="btn btn-primary" 
              onClick={() => {
                setPpeItemName('');
                setIsPpeItemModalOpen(true);
              }}
            >
              <FiPlus />
              <span>Add PPE Item</span>
            </button>
          )}
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="plant-tabs-nav">
        <button
          className={`btn ${activeTab === 'zones' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => { setActiveTab('zones'); setSearchTerm(''); }}
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <FiMapPin />
          <span>Plant Zones</span>
          <Badge variant={activeTab === 'zones' ? 'light' : 'secondary'}>{zones.length}</Badge>
        </button>

        <button
          className={`btn ${activeTab === 'departments' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => { setActiveTab('departments'); setSearchTerm(''); }}
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <FiBriefcase />
          <span>Departments</span>
          <Badge variant={activeTab === 'departments' ? 'light' : 'secondary'}>{departments.length}</Badge>
        </button>

        <button
          className={`btn ${activeTab === 'ppe' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => { setActiveTab('ppe'); setSearchTerm(''); }}
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <FiShield />
          <span>Master PPE Catalog</span>
          <Badge variant={activeTab === 'ppe' ? 'light' : 'secondary'}>{ppeItems.length}</Badge>
        </button>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="card" style={{ marginBottom: '24px', padding: '16px 20px' }}>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="input-with-icon" style={{ flex: 1, minWidth: '240px' }}>
            <FiSearch className="input-icon" />
            <input 
              type="text" 
              className="form-control" 
              placeholder={`Search ${activeTab === 'zones' ? 'zones by name or department' : activeTab === 'departments' ? 'departments' : 'PPE equipment'}...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {activeTab === 'zones' && departments.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <select 
                className="form-control"
                style={{ width: '220px' }}
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
              >
                <option value="All">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* ========================================================= */}
      {/* TAB 1: PLANT ZONES                                        */}
      {/* ========================================================= */}
      {activeTab === 'zones' && (
        <div className="table-responsive">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Zone Name</th>
                <th>Department</th>
                <th>Risk Profile</th>
                <th>Mandatory PPE Equipment</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredZones.length > 0 ? (
                filteredZones.map((z) => {
                  const reqs = zonePpeMap[z.id] || [];
                  return (
                    <tr key={z.id}>
                      <td style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <FiMapPin style={{ color: 'var(--primary)' }} />
                          <span>{z.name}</span>
                        </div>
                      </td>
                      <td>
                        <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>
                          {z.department_name || 'Unassigned'}
                        </span>
                      </td>
                      <td>
                        <Badge variant={z.risk_level === 'High' ? 'danger' : z.risk_level === 'Moderate' ? 'warning' : 'success'}>
                          {z.risk_level || 'Low'} Risk
                        </Badge>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                          {reqs.length > 0 ? (
                            reqs.map((r, i) => (
                              <span 
                                key={i} 
                                style={{
                                  padding: '3px 8px',
                                  fontSize: '0.75rem',
                                  background: '#EFF6FF',
                                  color: 'var(--primary)',
                                  borderRadius: '4px',
                                  fontWeight: 600,
                                  border: '1px solid #BFDBFE'
                                }}
                              >
                                {r.ppe_name || 'PPE Gear'}
                              </span>
                            ))
                          ) : (
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>None set</span>
                          )}
                          <button
                            className="btn btn-outline btn-sm"
                            style={{ padding: '2px 8px', fontSize: '0.75rem' }}
                            onClick={() => openConfigurePpe(z)}
                            title="Configure required PPE gear for this zone"
                          >
                            <FiSliders /> Rules
                          </button>
                        </div>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
                          <button
                            className="btn-icon btn-outline"
                            title="Configure PPE Requirements"
                            onClick={() => openConfigurePpe(z)}
                          >
                            <FiShield style={{ color: 'var(--primary)' }} />
                          </button>
                          <button
                            className="btn-icon btn-outline"
                            title="Edit Zone"
                            onClick={() => {
                              setZoneForm({
                                id: z.id,
                                name: z.name,
                                department_id: z.department_id,
                                risk_level: z.risk_level || 'Low',
                              });
                              setIsZoneModalOpen(true);
                            }}
                          >
                            <FiEdit2 style={{ color: 'var(--warning)' }} />
                          </button>
                          <button
                            className="btn-icon btn-outline"
                            title="Delete Zone"
                            onClick={() => setDeleteModal({ isOpen: true, type: 'zone', item: z })}
                          >
                            <FiTrash2 style={{ color: 'var(--danger)' }} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                    {loading
                      ? 'Loading plant zones from database...'
                      : zones.length === 0
                      ? 'No plant zones found in database. Add your first zone using the button above!'
                      : 'No zones match your search criteria.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: DEPARTMENTS                                        */}
      {/* ========================================================= */}
      {activeTab === 'departments' && (
        <div className="table-responsive">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Department Name</th>
                <th>Department ID</th>
                <th>Active Plant Zones</th>
                <th>Registered Date</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDepts.length > 0 ? (
                filteredDepts.map((d) => {
                  const associatedZones = zones.filter((z) => z.department_id === d.id);
                  return (
                    <tr key={d.id}>
                      <td style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <FiBriefcase style={{ color: 'var(--primary)' }} />
                          <span>{d.name}</span>
                        </div>
                      </td>
                      <td style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {d.id}
                      </td>
                      <td>
                        <Badge variant={associatedZones.length > 0 ? 'info' : 'secondary'}>
                          {associatedZones.length} Zones
                        </Badge>
                      </td>
                      <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        {d.created_at ? new Date(d.created_at).toLocaleDateString() : '—'}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
                          <button
                            className="btn-icon btn-outline"
                            title="Edit Department"
                            onClick={() => {
                              setDeptForm({ id: d.id, name: d.name });
                              setIsDeptModalOpen(true);
                            }}
                          >
                            <FiEdit2 style={{ color: 'var(--warning)' }} />
                          </button>
                          <button
                            className="btn-icon btn-outline"
                            title="Delete Department"
                            onClick={() => setDeleteModal({ isOpen: true, type: 'department', item: d })}
                          >
                            <FiTrash2 style={{ color: 'var(--danger)' }} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                    {loading
                      ? 'Loading departments from database...'
                      : 'No departments found. Click "+ Add Department" to create your first department!'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: PPE MASTER CATALOG                                 */}
      {/* ========================================================= */}
      {activeTab === 'ppe' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
            {filteredPpe.length > 0 ? (
              filteredPpe.map((item) => (
                <div 
                  key={item.id} 
                  className="card" 
                  style={{ 
                    display: 'flex', 
                    flexDirection: 'row', 
                    alignItems: 'center', 
                    justifyContent: 'space-between',
                    padding: '16px 20px',
                    margin: 0
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '8px',
                      background: '#EFF6FF',
                      color: 'var(--primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.2rem'
                    }}>
                      <FiShield />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{item.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>PPE Master ID: {item.id.slice(0, 8)}...</div>
                    </div>
                  </div>

                  <button
                    className="btn-icon btn-outline"
                    title="Delete PPE Item"
                    onClick={() => setDeleteModal({ isOpen: true, type: 'ppe', item })}
                  >
                    <FiTrash2 style={{ color: 'var(--danger)' }} />
                  </button>
                </div>
              ))
            ) : (
              <div className="card" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                {loading
                  ? 'Loading PPE items from catalog...'
                  : 'No PPE items registered. Click "+ Add PPE Item" to add items like Helmet, Vest, Goggles, Boots.'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: ADD / EDIT DEPARTMENT                              */}
      {/* ========================================================= */}
      <Modal
        isOpen={isDeptModalOpen}
        onClose={() => setIsDeptModalOpen(false)}
        title={deptForm.id ? 'Edit Department' : 'Add New Department'}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setIsDeptModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSaveDept}>
              {deptForm.id ? 'Save Changes' : 'Create Department'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSaveDept}>
          <div className="form-group">
            <label className="form-label">Department Name *</label>
            <input 
              type="text" 
              className="form-control"
              placeholder="e.g. Chemical Processing or Fabrication Yard"
              value={deptForm.name}
              onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
              required
              autoFocus
            />
          </div>
        </form>
      </Modal>

      {/* ========================================================= */}
      {/* MODAL: ADD / EDIT ZONE                                    */}
      {/* ========================================================= */}
      <Modal
        isOpen={isZoneModalOpen}
        onClose={() => setIsZoneModalOpen(false)}
        title={zoneForm.id ? 'Edit Plant Zone' : 'Add New Plant Zone'}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setIsZoneModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSaveZone}>
              {zoneForm.id ? 'Save Changes' : 'Create Zone'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSaveZone}>
          <div className="form-group">
            <label className="form-label">Zone Name *</label>
            <input 
              type="text" 
              className="form-control"
              placeholder="e.g. Heavy Machining Bay 1"
              value={zoneForm.name}
              onChange={(e) => setZoneForm({ ...zoneForm, name: e.target.value })}
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label className="form-label">Parent Department *</label>
            <select 
              className="form-control"
              value={zoneForm.department_id}
              onChange={(e) => setZoneForm({ ...zoneForm, department_id: e.target.value })}
              required
            >
              <option value="" disabled>Select Department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Hazard Risk Level *</label>
            <select 
              className="form-control"
              value={zoneForm.risk_level}
              onChange={(e) => setZoneForm({ ...zoneForm, risk_level: e.target.value })}
              required
            >
              <option value="Low">Low Risk</option>
              <option value="Moderate">Moderate Risk</option>
              <option value="High">High Risk</option>
            </select>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
              Determines violation severity when AI detects missing safety gear.
            </span>
          </div>
        </form>
      </Modal>

      {/* ========================================================= */}
      {/* MODAL: ADD PPE ITEM                                       */}
      {/* ========================================================= */}
      <Modal
        isOpen={isPpeItemModalOpen}
        onClose={() => setIsPpeItemModalOpen(false)}
        title="Add PPE Equipment to Catalog"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setIsPpeItemModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSavePpeItem}>Add to Catalog</button>
          </>
        }
      >
        <form onSubmit={handleSavePpeItem}>
          <div className="form-group">
            <label className="form-label">PPE Equipment Name *</label>
            <input 
              type="text" 
              className="form-control"
              placeholder="e.g. Safety Helmet, High-Vis Vest, Goggles, Steel-Toe Boots"
              value={ppeItemName}
              onChange={(e) => setPpeItemName(e.target.value)}
              required
              autoFocus
            />
          </div>
        </form>
      </Modal>

      {/* ========================================================= */}
      {/* MODAL: CONFIGURE ZONE PPE RULES                           */}
      {/* ========================================================= */}
      <Modal
        isOpen={!!configurePpeZone}
        onClose={() => setConfigurePpeZone(null)}
        title={`Configure PPE Rules for "${configurePpeZone?.name}"`}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setConfigurePpeZone(null)} disabled={isSavingPpe}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleSaveZonePpeRequirements} disabled={isSavingPpe}>
              {isSavingPpe ? 'Saving Rules...' : 'Save PPE Requirements'}
            </button>
          </>
        }
      >
        {configurePpeZone && (
          <div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
              Select which PPE items are <strong>compulsory</strong> for workers inside{' '}
              <strong style={{ color: 'var(--primary)' }}>{configurePpeZone.name}</strong>. The AI monitoring engine will flag violations if any of these are missing.
            </p>

            {ppeItems.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {ppeItems.map((item) => {
                  const isChecked = selectedPpeIds.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      onClick={() => togglePpeSelection(item.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '12px 16px',
                        borderRadius: 'var(--border-radius-sm)',
                        border: isChecked ? '1.5px solid var(--primary)' : '1px solid var(--border-color)',
                        background: isChecked ? '#EFF6FF' : 'var(--bg-card)',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        {isChecked ? (
                          <FiCheckSquare style={{ fontSize: '1.3rem', color: 'var(--primary)' }} />
                        ) : (
                          <FiSquare style={{ fontSize: '1.3rem', color: 'var(--text-muted)' }} />
                        )}
                        <span style={{ fontWeight: 600, color: isChecked ? 'var(--primary)' : 'var(--text-main)' }}>
                          {item.name}
                        </span>
                      </div>

                      <Badge variant={isChecked ? 'primary' : 'secondary'}>
                        {isChecked ? 'Mandatory' : 'Optional'}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                <p>No master PPE items found in catalog.</p>
                <button 
                  type="button" 
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    setConfigurePpeZone(null);
                    setActiveTab('ppe');
                    setIsPpeItemModalOpen(true);
                  }}
                  style={{ marginTop: '8px' }}
                >
                  <FiPlus /> Add PPE Items First
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* ========================================================= */}
      {/* MODAL: DELETE CONFIRMATION                                */}
      {/* ========================================================= */}
      <Modal
        isOpen={deleteModal.isOpen}
        onClose={() => !isDeleting && setDeleteModal({ isOpen: false, type: null, item: null })}
        title="Confirm Deletion"
        footer={
          <>
            <button 
              className="btn btn-secondary" 
              onClick={() => setDeleteModal({ isOpen: false, type: null, item: null })}
              disabled={isDeleting}
            >
              Cancel
            </button>
            <button 
              className="btn btn-danger" 
              onClick={handleConfirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : `Delete ${deleteModal.type}`}
            </button>
          </>
        }
      >
        {deleteModal.item && (
          <div>
            <p style={{ marginBottom: '12px' }}>
              Are you sure you want to delete {deleteModal.type}{' '}
              <strong>"{deleteModal.item.name}"</strong>?
            </p>
            <p style={{ fontSize: '0.85rem', color: '#EF4444', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <FiAlertTriangle /> This action cannot be undone. Associated records may be affected.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default PlantZones;
