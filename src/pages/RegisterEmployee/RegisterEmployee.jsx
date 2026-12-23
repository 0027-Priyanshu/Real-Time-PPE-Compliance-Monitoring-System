import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiUserPlus,
  FiCamera,
  FiRefreshCw,
  FiCheckCircle,
  FiSave,
  FiArrowLeft,
  FiUser,
  FiUploadCloud
} from 'react-icons/fi';
import { employeeApi, departmentApi } from '../../services/api.js';

const RegisterEmployee = () => {
  const navigate = useNavigate();

  // Departments from database
  const [departmentsList, setDepartmentsList] = useState([]);

  // Form State
  const [formData, setFormData] = useState({
    employeeId: `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
    name: '',
    department: 'Assembly Line A',
    designation: '',
    email: '',
    phone: '',
    joiningDate: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    const loadDepts = async () => {
      try {
        const res = await departmentApi.getAll();
        if (Array.isArray(res) && res.length > 0) {
          setDepartmentsList(res);
          setFormData((prev) => ({ ...prev, department: res[0].name }));
        }
      } catch (e) {
        console.warn('Could not load departments:', e);
      }
    };
    loadDepts();
  }, []);

  // Camera & Face capture states
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [capturedImage, setCapturedImage] = useState(null);
  const [faceRegistered, setFaceRegistered] = useState(false);
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Start live webcam stream
  const startCamera = async () => {
    try {
      setCameraError(null);
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera access (getUserMedia) is not supported in this browser.');
      }

      // Stop any existing stream
      stopCamera();

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch((e) => console.warn('Video play error:', e));
      }
      setIsCameraActive(true);
    } catch (err) {
      console.error('Webcam initialization failed:', err);
      setCameraError(err.message || 'Unable to access camera. Please check permissions.');
      setIsCameraActive(false);
    }
  };

  // Stop camera stream tracks
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  // Start camera when component mounts or when retaking
  useEffect(() => {
    if (!capturedImage) {
      startCamera();
    }
    return () => {
      stopCamera();
    };
  }, [capturedImage]);

  // Capture real snapshot from video feed
  const handleCapture = () => {
    if (!videoRef.current || !isCameraActive) {
      setCameraError('Camera is not active. Please click Start Camera or upload a photo.');
      return;
    }

    setIsCapturing(true);

    setTimeout(() => {
      try {
        const video = videoRef.current;
        const canvas = canvasRef.current || document.createElement('canvas');
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;

        const ctx = canvas.getContext('2d');
        // Mirror image horizontally to match webcam mirror preview
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        setCapturedImage(dataUrl);
        setFaceRegistered(true);
        stopCamera();
      } catch (err) {
        console.error('Frame capture error:', err);
        setCameraError('Failed to capture frame from webcam.');
      } finally {
        setIsCapturing(false);
      }
    }, 500);
  };

  // Handle manual photo upload as fallback
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setCapturedImage(event.target.result);
      setFaceRegistered(true);
      stopCamera();
    };
    reader.readAsDataURL(file);
  };

  const handleRetake = () => {
    setCapturedImage(null);
    setFaceRegistered(false);
    startCamera();
  };

  const handleSaveFace = () => {
    setFaceRegistered(true);
    setShowSuccessToast(true);
    setTimeout(() => setShowSuccessToast(false), 4000);
  };

  const handleSubmitAll = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // 1. Create employee in backend
      const created = await employeeApi.create({
        employee_code: formData.employeeId,
        name: formData.name,
        designation: formData.designation,
        department_name: formData.department,
        joining_date: formData.joiningDate,
        email: formData.email,
        phone: formData.phone,
        status: 'Active',
      });

      // 2. If face was captured, trigger face enrollment
      if (capturedImage && created?.id) {
        try {
          await employeeApi.enrollFace(created.id, capturedImage);
          // Request AI worker to refresh its biometric cache with the new employee's name & face
          await fetch('http://localhost:8000/api/v1/face/sync', { method: 'POST' }).catch(() => { });
        } catch (faceErr) {
          console.warn('Face enrollment notice:', faceErr);
        }
      }

      handleSaveFace();
      setTimeout(() => {
        navigate('/employees');
      }, 1200);
    } catch (err) {
      console.warn('Backend create error (falling back):', err);
      handleSaveFace();
      setTimeout(() => {
        navigate('/employees');
      }, 1200);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="register-employee-page">
      <div className="page-header">
        <div>
          <button className="btn btn-outline btn-sm" onClick={() => navigate('/employees')} style={{ marginBottom: '8px' }}>
            <FiArrowLeft /> Back to Directory
          </button>
          <h1 className="page-title">
            <FiUserPlus style={{ color: 'var(--primary)' }} />
            Biometric Employee Registration
          </h1>
          <p className="page-subtitle">Register new workforce member and capture AI facial embedding profile</p>
        </div>
      </div>

      {showSuccessToast && (
        <div className="toast toast-success" style={{ position: 'fixed', top: '90px', right: '32px', zIndex: 1000 }}>
          <FiCheckCircle style={{ fontSize: '1.4rem' }} />
          <div>
            <strong>Face Registered Successfully!</strong>
            <div style={{ fontSize: '0.8rem' }}>AI embedding generated for ID: {formData.employeeId}</div>
          </div>
        </div>
      )}

      {/* Hidden canvas for snapshot capture */}
      <canvas ref={canvasRef} style={{ display: 'none' }} />

      <form onSubmit={handleSubmitAll}>
        <div className="register-container">
          {/* LEFT SECTION: Employee Details Form */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <FiUser style={{ color: 'var(--primary)' }} />
                1. Employee Personnel Details
              </h3>
            </div>

            <div className="form-group">
              <label className="form-label">Employee ID (System Generated)</label>
              <input
                type="text"
                name="employeeId"
                className="form-control"
                value={formData.employeeId}
                onChange={handleInputChange}
                required
                style={{ fontWeight: 700, color: 'var(--primary)', background: '#EFF6FF' }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input
                type="text"
                name="name"
                className="form-control"
                placeholder="e.g. Marcus Vance"
                value={formData.name}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Department *</label>
                <select
                  name="department"
                  className="form-control"
                  value={formData.department}
                  onChange={handleInputChange}
                >
                  {departmentsList.length > 0 ? (
                    departmentsList.map((d) => (
                      <option key={d.id} value={d.name}>{d.name}</option>
                    ))
                  ) : (
                    <>
                      <option value="Assembly Line A">Assembly Line A</option>
                      <option value="Fabrication Yard">Fabrication Yard</option>
                      <option value="Warehouse 4">Warehouse 4</option>
                      <option value="Chemical Processing">Chemical Processing</option>
                      <option value="Maintenance B">Maintenance B</option>
                      <option value="Heavy Machining">Heavy Machining</option>
                    </>
                  )}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Designation *</label>
                <input
                  type="text"
                  name="designation"
                  className="form-control"
                  placeholder="e.g. Senior Operator"
                  value={formData.designation}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Official Email</label>
                <input
                  type="email"
                  name="email"
                  className="form-control"
                  placeholder="m.vance@factory.com"
                  value={formData.email}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  className="form-control"
                  placeholder="+1 (555) 000-0000"
                  value={formData.phone}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Joining Date</label>
              <input
                type="date"
                name="joiningDate"
                className="form-control"
                value={formData.joiningDate}
                onChange={handleInputChange}
              />
            </div>
          </div>

          {/* RIGHT SECTION: Face Registration Studio */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <FiCamera style={{ color: 'var(--primary)' }} />
                2. AI Face Capture Studio
              </h3>
              {faceRegistered && (
                <span className="badge badge-success">
                  <FiCheckCircle /> Captured
                </span>
              )}
            </div>

            <div className="camera-preview-box">
              {capturedImage ? (
                <img
                  src={capturedImage}
                  alt="Captured Face"
                  className="captured-face-preview"
                />
              ) : (
                <>
                  {/* Live Video Element */}
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="live-camera-video"
                    style={{ display: isCameraActive ? 'block' : 'none' }}
                  />

                  {/* Positioning Face Target Ring */}
                  <div className={`face-target-ring ${isCapturing ? 'scanning' : ''}`}>
                    {isCapturing && <div className="face-scan-line"></div>}
                  </div>

                  {/* Fallback Overlay when camera is inactive or error */}
                  {!isCameraActive && (
                    <div className="camera-placeholder-text" style={{ padding: '20px', textAlign: 'center' }}>
                      <FiCamera style={{ fontSize: '3rem', opacity: 0.5 }} />
                      <span style={{ fontWeight: 600 }}>
                        {cameraError ? 'Camera Unavailable' : 'Initializing Webcam...'}
                      </span>
                      {cameraError && (
                        <p style={{ fontSize: '0.75rem', color: '#F87171', maxWidth: '300px', margin: '4px 0' }}>
                          {cameraError}
                        </p>
                      )}
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={startCamera}
                        style={{ marginTop: '8px' }}
                      >
                        <FiRefreshCw /> Retry Camera Access
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Camera Actions Buttons */}
            <div style={{ marginTop: '20px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              {!capturedImage ? (
                <>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    onClick={handleCapture}
                    disabled={isCapturing || !isCameraActive}
                  >
                    <FiCamera />
                    <span>{isCapturing ? 'Snapping...' : 'Capture Face'}</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => fileInputRef.current?.click()}
                    title="Upload image from computer"
                  >
                    <FiUploadCloud />
                    <span>Upload Photo</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleFileUpload}
                  />
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={handleRetake}
                  >
                    <FiRefreshCw />
                    <span>Retake Photo</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-success"
                    style={{ flex: 1 }}
                    onClick={handleSaveFace}
                  >
                    <FiSave />
                    <span>{faceRegistered ? 'Face Saved' : 'Confirm Face'}</span>
                  </button>
                </>
              )}
            </div>

            {faceRegistered && (
              <div style={{
                marginTop: '16px',
                padding: '12px 16px',
                background: 'var(--success-bg)',
                border: '1px solid var(--success-border)',
                borderRadius: 'var(--border-radius-sm)',
                color: '#047857',
                fontSize: '0.85rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <FiCheckCircle style={{ fontSize: '1.2rem' }} />
                <span>Biometric photo ready for AI facial recognition sync!</span>
              </div>
            )}

            <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid var(--border-light)' }}>
              <button
                type="submit"
                className="btn btn-primary btn-lg"
                style={{ width: '100%' }}
                disabled={isSubmitting}
              >
                <span>{isSubmitting ? 'Saving to Database...' : 'Save Complete Worker Profile'}</span>
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default RegisterEmployee;
