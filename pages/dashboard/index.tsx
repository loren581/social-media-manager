import React from 'react';
import DashboardLayout from '../../components/dashboard/layout/DashboardLayout';
import BioBrandPage from '../../components/dashboard/pages/BioBrandPage';
import ProtectedRoute from '../../components/ProtectedRoute';

const DashboardIndexPage = () => {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <BioBrandPage />
      </DashboardLayout>
    </ProtectedRoute>
  );
};

export default DashboardIndexPage;

