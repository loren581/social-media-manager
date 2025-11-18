import React from 'react';
import DashboardLayout from '../../components/dashboard/layout/DashboardLayout';
import SettingsPage from '../../components/dashboard/pages/SettingsPage';
import ProtectedRoute from '../../components/ProtectedRoute';

const SettingsRoute = () => (
  <ProtectedRoute>
    <DashboardLayout>
      <SettingsPage />
    </DashboardLayout>
  </ProtectedRoute>
);

export default SettingsRoute;

