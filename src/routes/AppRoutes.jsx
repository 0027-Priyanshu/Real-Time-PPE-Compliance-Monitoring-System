import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import Login from '../pages/Login/Login';
import Dashboard from '../pages/Dashboard/Dashboard';
import Employees from '../pages/Employees/Employees';
import RegisterEmployee from '../pages/RegisterEmployee/RegisterEmployee';
import CameraManagement from '../pages/Camera/CameraManagement';
import LiveMonitoring from '../pages/Monitoring/LiveMonitoring';
import ViolationManagement from '../pages/Violations/ViolationManagement';
import Reports from '../pages/Reports/Reports';
import PlantZones from '../pages/PlantZones/PlantZones';
import Settings from '../pages/Settings/Settings';

const AppRoutes = () => {
  return (
    <Routes>
      {/* Unauthenticated Login Route */}
      <Route path="/login" element={<Login />} />

      {/* Main Authenticated Layout Routes */}
      <Route path="/" element={<AppLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="employees" element={<Employees />} />
        <Route path="register-employee" element={<RegisterEmployee />} />
        <Route path="cameras" element={<CameraManagement />} />
        <Route path="plant-zones" element={<PlantZones />} />
        <Route path="monitoring" element={<LiveMonitoring />} />
        <Route path="violations" element={<ViolationManagement />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      {/* Fallback wildcard */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
