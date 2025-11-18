import React from 'react';
import DashboardLayout from '../../components/dashboard/layout/DashboardLayout';
import CalendarPage from '../../components/dashboard/pages/CalendarPage';
import ProtectedRoute from '../../components/ProtectedRoute';

const CalendarRoute = () => (
  <ProtectedRoute>
    <DashboardLayout>
      <CalendarPage />
    </DashboardLayout>
  </ProtectedRoute>
);

export default CalendarRoute;

