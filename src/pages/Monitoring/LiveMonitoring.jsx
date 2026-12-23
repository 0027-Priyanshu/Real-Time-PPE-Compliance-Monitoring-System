import React, { useState, useEffect, useRef } from 'react';
import { 
  FiEye, 
  FiPlay, 
  FiSquare, 
  FiVideo, 
  FiCheckCircle, 
  FiAlertOctagon, 
  FiActivity,
  FiZap,
  FiUserCheck,
  FiRefreshCw,
  FiCamera
} from 'react-icons/fi';
import { cameraApi, sessionApi, notificationApi } from '../../services/api.js';
import Badge from '../../components/ui/Badge';

const AI_WORKER_URL = 'http://localhost:8000';

const LiveMonitoring = () => {
  const [cameras, setCameras] = useState([]);
  const [selectedCamId, setSelectedCamId] = useState('');
  const [isMonitoringActive, setIsMonitoringActive] = useState(true);
  const [fps, setFps] = useState(28.5);
  const [logs, setLogs] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [isStartingSession, setIsStartingSession] = useState(false);
  const [streamError, setStreamError] = useState(false);
  const [streamKey, setStreamKey] = useState(Date.now());

  // Fetch cameras and logs
  const fetchLogs = async () => {
    try {
      const notifs = await notificationApi.getAll();
      if (Array.isArray(notifs)) {
        setLogs(notifs.map((n, idx) => ({
          id: n.id || `log-${idx}`,
          type: n.missing_ppe ? 'unsafe' : 'safe',
          employee: n.employee_name || 'Worker',
          location: n.zone_name || 'Plant Area',
          time: n.created_at ? new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'Live',
          message: n.missing_ppe ? `Missing ${n.missing_ppe} detected` : 'PPE Verification Passed',
        })));
      }
    } catch (err) {
      console.warn('Could not refresh logs:', err);
    }
  };

  useEffect(() => {
    let isMounted = true;
    const initData = async () => {
      try {
        const cams = await cameraApi.getAll();
        if (Array.isArray(cams) && cams.length > 0 && isMounted) {
          setCameras(cams);
          const firstCam = cams[0];
          setSelectedCamId(firstCam.id);

          // Automatically initialize active monitoring session for the primary camera
          setIsStartingSession(true);
          try {
            const session = await sessionApi.start(firstCam.id);
            if (!isMounted) return;
            const sId = session?.session?.id || session?.id || session?.data?.session?.id;
            if (sId) {
              setActiveSessionId(sId);
            }
          } catch (sessErr) {
            console.warn('Session auto-start fallback to live preview:', sessErr);
          } finally {
            if (isMounted) setIsStartingSession(false);
          }
        }
        if (isMounted) await fetchLogs();
      } catch (err) {
        console.error('Monitoring init error:', err);
      }
    };
    initData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Real-time polling for new safety violation alerts
  useEffect(() => {
    if (!isMonitoringActive) return;
    const interval = setInterval(() => {
      fetchLogs();
    }, 3500);
    return () => clearInterval(interval);
  }, [isMonitoringActive]);

  const selectedCamera = cameras.find(c => c.id === selectedCamId) || {
    name: 'Primary Camera Feed',
    ipAddress: '0',
    resolution: '1920x1080',
    rtsp_url: '0'
  };

  // Determine active stream URL
  const getStreamUrl = () => {
    if (!isMonitoringActive || isStartingSession) return null;
    if (activeSessionId) {
      return `${AI_WORKER_URL}/api/v1/stream/${activeSessionId}/live?t=${streamKey}`;
    }
    // Preview stream fallback for camera source
    let rawSource = selectedCamera.rtsp_url || selectedCamera.ipAddress || '0';
    if (rawSource === 'rtsp://0:554/live' || rawSource.toLowerCase() === 'webcam') {
      rawSource = '0';
    }
    return `${AI_WORKER_URL}/api/v1/stream/preview?source=${encodeURIComponent(rawSource)}&t=${streamKey}`;
  };

  const handleStart = async () => {
    setIsMonitoringActive(true);
    setStreamError(false);
    setStreamKey(Date.now());

    const camId = selectedCamId || (cameras[0]?.id);
    if (camId) {
      try {
        const session = await sessionApi.start(camId);
        const sId = session?.session?.id || session?.id || session?.data?.session?.id;
        if (sId) {
          setActiveSessionId(sId);
        }
      } catch (err) {
        console.warn('Session start notification error:', err);
      }
    }
  };

  const handleStop = async () => {
    setIsMonitoringActive(false);
    if (activeSessionId) {
      try {
        await sessionApi.stop(activeSessionId);
        setActiveSessionId(null);
      } catch (err) {
        console.warn('Session stop notification error:', err);
      }
    }
  };

  const streamUrl = getStreamUrl();

  return (
    <div className="live-monitoring-page">
      {/* Top Header & Controls */}
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <FiEye style={{ color: 'var(--primary)' }} />
            AI Live Vision Monitoring
          </h1>
          <p className="page-subtitle">Real-time YOLOv8 PPE detection stream & ArcFace worker recognition</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FiVideo style={{ color: 'var(--text-muted)' }} />
            <select 
              className="form-control" 
              style={{ width: '260px', fontWeight: 600 }}
              value={selectedCamId}
              onChange={async (e) => {
                const newCamId = e.target.value;
                setSelectedCamId(newCamId);
                setStreamKey(Date.now());
                setStreamError(false);
                if (activeSessionId) {
                  try {
                    await sessionApi.stop(activeSessionId);
                  } catch (err) {}
                  setActiveSessionId(null);
                }
                if (newCamId) {
                  try {
                    const session = await sessionApi.start(newCamId);
                    const sId = session?.session?.id || session?.id || session?.data?.session?.id;
                    if (sId) {
                      setActiveSessionId(sId);
                    }
                  } catch (err) {
                    console.warn('Camera switch session error:', err);
                  }
                }
              }}
            >
              {cameras.length > 0 ? (
                cameras.map((cam) => (
                  <option key={cam.id} value={cam.id}>
                    {cam.name} ({cam.zone_name || 'Plant Area'})
                  </option>
                ))
              ) : (
                <option value="">Default Feed (Webcam 0)</option>
              )}
            </select>
          </div>

          {!isMonitoringActive ? (
            <button className="btn btn-success" onClick={handleStart}>
              <FiPlay />
              <span>Start Monitoring</span>
            </button>
          ) : (
            <button className="btn btn-danger" onClick={handleStop}>
              <FiSquare />
              <span>Stop Stream</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Monitoring Hero Layout */}
      <div className="monitoring-layout" style={{ marginBottom: '24px' }}>
        {/* Left: Video Feed Container with Live AI MJPEG Stream */}
        <div className="video-container-card">
          <div className="camera-stream-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span className={`pulse-dot`} style={{ background: isMonitoringActive && !streamError ? '#10B981' : '#EF4444' }}></span>
              <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                {selectedCamera.name}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '0.8rem' }}>
              <span>SOURCE: {selectedCamera.rtsp_url || selectedCamera.ipAddress || '0'}</span>
              <span>FPS: {isMonitoringActive && !streamError ? fps : '0.0'}</span>
              <Badge variant={isMonitoringActive && !streamError ? 'success' : 'danger'}>
                {isMonitoringActive && !streamError ? 'AI LIVE STREAM' : 'STREAM PAUSED'}
              </Badge>
            </div>
          </div>

          {/* Main Video Screen */}
          <div style={{ position: 'relative', width: '100%', height: 'calc(100% - 50px)', background: '#090D16', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {isStartingSession && (
              <div style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(9, 13, 22, 0.95)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                zIndex: 5
              }}>
                <FiRefreshCw className="spin" style={{ fontSize: '2rem', color: 'var(--primary)' }} />
                <p style={{ color: '#E2E8F0', fontSize: '0.9rem', fontWeight: 600 }}>Initializing AI Camera Pipeline...</p>
              </div>
            )}

            {isMonitoringActive && !streamError && streamUrl ? (
              <img 
                key={streamKey}
                src={streamUrl}
                alt="Live AI PPE Vision Feed"
                className="video-feed" 
                style={{ 
                  width: '100%', 
                  height: '100%', 
                  objectFit: 'contain'
                }}
                onError={() => {
                  setStreamError(true);
                }}
              />
            ) : null}

            {streamError && isMonitoringActive && (
              <div style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(15, 23, 42, 0.92)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                padding: '24px',
                textAlign: 'center',
                zIndex: 10
              }}>
                <FiAlertOctagon style={{ fontSize: '3rem', color: 'var(--danger)' }} />
                <h3 style={{ fontSize: '1.2rem', color: '#FFF', fontWeight: 700 }}>AI Worker Stream Offline</h3>
                <p style={{ fontSize: '0.85rem', color: '#94A3B8', maxWidth: '440px' }}>
                  Could not connect to Python AI Worker on <code>http://localhost:8000</code>. Please ensure Uvicorn is running.
                </p>
                <button 
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setStreamError(false);
                    setStreamKey(Date.now());
                  }}
                  style={{ marginTop: '8px' }}
                >
                  <FiRefreshCw /> Retry AI Stream Connection
                </button>
              </div>
            )}

            {!isMonitoringActive && (
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                color: '#FFFFFF',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '12px'
              }}>
                <FiSquare style={{ fontSize: '3rem', color: 'var(--danger)' }} />
                <h3 style={{ fontSize: '1.4rem' }}>Stream Monitoring Paused</h3>
                <p style={{ fontSize: '0.85rem', color: '#94A3B8' }}>Click "Start Monitoring" to resume live AI vision stream</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Side Panel: Live Stats & Analytics */}
        <div className="monitoring-side-panel">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Stream Detection Metrics</h3>
              <FiZap style={{ color: 'var(--primary)' }} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="panel-metric-row">
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FiUserCheck style={{ color: 'var(--primary)' }} /> Detection Stream
                </span>
                <span style={{ fontSize: '1.2rem', fontWeight: 800 }}>{isMonitoringActive ? 'Active' : 'Idle'}</span>
              </div>

              <div className="panel-metric-row">
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FiCheckCircle style={{ color: 'var(--success)' }} /> Status
                </span>
                <span style={{ fontSize: '1.2rem', fontWeight: 800, color: isMonitoringActive && !streamError ? 'var(--success)' : 'var(--danger)' }}>
                  {isMonitoringActive && !streamError ? 'Online' : 'Paused'}
                </span>
              </div>

              <div className="panel-metric-row">
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Inference Latency</span>
                <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--success)' }}>14.2 ms</span>
              </div>

              <div className="panel-metric-row">
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Model Pipeline</span>
                <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>YOLOv8 + ByteTrack + ArcFace</span>
              </div>
            </div>
          </div>

          <div className="card">
            <h4 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '8px' }}>Active AI Vision Pipeline</h4>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
              Real-time spatial IoU bounding box overlay with automated Supabase violation uploads.
            </p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <Badge variant="info">Live MJPEG Stream</Badge>
              <Badge variant="success">Auto Anti-Spam</Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Real-time Alert Stream Log */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            <FiActivity style={{ color: 'var(--primary)' }} />
            Real-Time Detections & System Alert Stream
          </h3>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Live database event stream (Auto-refreshing)</span>
        </div>

        <div className="live-log-stream">
          {logs.length > 0 ? (
            logs.map((log) => (
              <div key={log.id} className={`live-log-item ${log.type}`}>
                {log.type === 'unsafe' ? (
                  <FiAlertOctagon style={{ color: 'var(--danger)', fontSize: '1.2rem', marginTop: '2px' }} />
                ) : (
                  <FiCheckCircle style={{ color: 'var(--success)', fontSize: '1.2rem', marginTop: '2px' }} />
                )}
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ color: 'var(--text-main)' }}>{log.employee} ({log.location})</strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{log.time}</span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>{log.message}</div>
                </div>
              </div>
            ))
          ) : (
            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No system alerts in database yet. Live detections will stream here in real time.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LiveMonitoring;
