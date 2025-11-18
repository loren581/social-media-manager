import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { onAuthStateChange } from '../lib/auth';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireApproval?: boolean;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ 
  children, 
  requireApproval = true 
}) => {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    // Listen for auth state changes
    const unsubscribe = onAuthStateChange((user) => {
      if (!user) {
        router.push('/dashboard/sign-in');
        return;
      }
      
      // Redirect admin users to admin dashboard
      if (user.isAdmin) {
        router.push('/admin/dashboard');
        return;
      }
      
      if (requireApproval && !user.approved) {
        router.push('/dashboard/awaiting-approval');
        return;
      }
      
      setAuthenticated(true);
      setLoading(false);
    });

    return unsubscribe;
  }, [router, requireApproval]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!authenticated) {
    return null; // Router will handle redirect
  }

  return <>{children}</>;
};

export default ProtectedRoute;