import React from 'react';
import DashboardLayout from '../../components/dashboard/layout/DashboardLayout';
import CampaignsPage from '../../components/dashboard/pages/CampaignsPage';
import ProtectedRoute from '../../components/ProtectedRoute';

const CampaignsRoute = () => (
  <ProtectedRoute>
    <DashboardLayout>
      <CampaignsPage />
    </DashboardLayout>
  </ProtectedRoute>
);

export default CampaignsRoute;

