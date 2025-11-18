import React from 'react';
import DashboardLayout from '../../components/dashboard/layout/DashboardLayout';
import InstagramPage from '../../components/dashboard/pages/InstagramPage';
import ProtectedRoute from '../../components/ProtectedRoute';

const Instagram: React.FC = () => {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <InstagramPage />
      </DashboardLayout>
    </ProtectedRoute>
  );
};

export default Instagram;