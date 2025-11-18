import React, { useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Button from '../components/dashboard/ui/Button';
import Input from '../components/dashboard/ui/Input';
import Card from '../components/dashboard/ui/Card';
import BrandLogo from '../components/BrandLogo';

const SetupAdminPage: React.FC = () => {
  const router = useRouter();
  const [firebaseUid, setFirebaseUid] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSetupAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/admin/setup-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firebaseUid, email }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setSuccess(true);
        setTimeout(() => {
          router.push('/admin/dashboard');
        }, 2000);
      } else {
        setError(data.message || 'Failed to setup admin');
      }
    } catch (err) {
      setError('Network error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <>
        <Head>
          <title>Admin Setup Complete | FutureLabs</title>
        </Head>
        <div className="min-h-screen bg-gray-900 flex flex-col justify-center items-center py-12 sm:px-6 lg:px-8">
          <div className="flex items-center mb-8">
            <BrandLogo size={40} />
            <span className="ml-2 text-3xl font-bold text-gray-100">FutureLabs</span>
          </div>
          
          <Card className="max-w-md w-full">
            <div className="text-center">
              <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100 mb-4">
                <svg className="h-8 w-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              
              <h2 className="text-2xl font-bold text-gray-100 mb-4">
                Admin Setup Complete!
              </h2>
              
              <p className="text-gray-300 mb-6">
                Admin account has been created successfully. Redirecting to admin dashboard...
              </p>
              
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
            </div>
          </Card>
        </div>
      </>
    );
  }

  return (
    <>
      <Head>
        <title>Setup Admin | FutureLabs</title>
      </Head>
      <div className="min-h-screen bg-gray-900 flex flex-col justify-center items-center py-12 sm:px-6 lg:px-8">
        <div className="flex items-center mb-8">
          <BrandLogo size={40} />
          <span className="ml-2 text-3xl font-bold text-gray-100">FutureLabs</span>
        </div>
        
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <Card>
            <div className="text-center mb-6">
              <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-blue-100 mb-4">
                <svg className="h-8 w-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              
              <h2 className="text-2xl font-bold text-gray-100 mb-2">
                Setup First Admin
              </h2>
              
              <p className="text-gray-400 text-sm">
                This is a one-time setup to create the first admin account.
                This page will be disabled after the first admin is created.
              </p>
            </div>

            <form onSubmit={handleSetupAdmin} className="space-y-6">
              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-yellow-800">
                      <strong>Important:</strong> The user must already be registered in Firebase Auth. 
                      Get the Firebase UID from the Firebase Console.
                    </p>
                  </div>
                </div>
              </div>
              
              <Input
                id="firebaseUid"
                name="firebaseUid"
                type="text"
                label="Firebase UID"
                placeholder="e.g., kX9sF2mN8pV4dR3wQ7tY1zA6"
                required
                value={firebaseUid}
                onChange={(e) => setFirebaseUid(e.target.value)}
              />
              
              <Input
                id="email"
                name="email"
                type="email"
                label="Admin Email"
                placeholder="admin@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              
              <Button
                type="submit"
                className="w-full"
                disabled={loading}
              >
                {loading ? 'Creating Admin...' : 'Create Admin Account'}
              </Button>
            </form>
            
            {error && (
              <div className="mt-4 bg-red-50 border border-red-200 rounded-md p-4">
                <p className="text-sm text-red-800">{error}</p>
              </div>
            )}
            
            <div className="mt-6 text-center">
              <p className="text-xs text-gray-500">
                This page will automatically redirect after successful admin creation.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
};

export default SetupAdminPage;