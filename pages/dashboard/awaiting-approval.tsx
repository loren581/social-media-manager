import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import BrandLogo from '../../components/BrandLogo';
import Button from '../../components/dashboard/ui/Button';
import { onAuthStateChange, signOutFirebase } from '../../lib/auth';

const AwaitingApprovalPage: React.FC = () => {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Listen for auth state changes and approval status
    const unsubscribe = onAuthStateChange(async (user) => {
      if (!user) {
        router.push('/dashboard/sign-in');
        return;
      }
      
      setUserEmail(user.email || '');
      
      if (user.approved) {
        router.push('/dashboard');
      } else {
        setLoading(false);
      }
    });
    
    return unsubscribe;
  }, [router]);

  const handleSignOut = async () => {
    await signOutFirebase();
    router.push('/dashboard/sign-in');
  };

  const checkApprovalStatus = async () => {
    // This would typically be handled by the auth state listener
    // But can be used for manual refresh
    window.location.reload();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Awaiting Approval | FutureLabs</title>
      </Head>
      <div className="min-h-screen bg-gray-900 flex flex-col justify-center items-center py-12 sm:px-6 lg:px-8">
        <div className="flex items-center mb-8">
          <BrandLogo size={40} />
          <span className="ml-2 text-3xl font-bold text-gray-100">FutureLabs</span>
        </div>
        
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-gray-800 py-8 px-6 shadow-lg rounded-lg sm:px-10 border border-gray-700">
            <div className="text-center">
              <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-yellow-100 mb-4">
                <svg className="h-8 w-8 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              
              <h2 className="text-2xl font-bold text-gray-100 mb-4">
                Account Pending Approval
              </h2>
              
              <p className="text-gray-300 mb-6">
                Welcome! Your account ({userEmail}) has been created successfully. 
                Please wait for an administrator to approve your access to the dashboard.
              </p>
              
              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-6">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-yellow-800">
                      You will receive access once an admin approves your account. 
                      This page will automatically update when approved.
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="space-y-3">
                <Button 
                  onClick={checkApprovalStatus}
                  className="w-full"
                  variant="outline"
                >
                  Check Status
                </Button>
                
                <Button 
                  onClick={handleSignOut}
                  className="w-full"
                  variant="outline"
                >
                  Sign Out
                </Button>
              </div>
              
              <p className="mt-4 text-sm text-gray-400">
                Need help? Contact your administrator.
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default AwaitingApprovalPage;