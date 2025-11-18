import React, { useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Button from '../../components/dashboard/ui/Button';
import Input from '../../components/dashboard/ui/Input';
import Select from '../../components/dashboard/ui/Select';
import Card from '../../components/dashboard/ui/Card';
import BrandLogo from '../../components/BrandLogo';
import AdminProtectedRoute from '../../components/AdminProtectedRoute';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { auth } from '../../lib/firebase';

const AddAdminPage: React.FC = () => {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState('admin');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    try {
      // Step 1: Create Firebase user
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // Step 2: Update display name
      await updateProfile(user, { displayName });
      
      // Step 3: Create user in database and make admin
      const response = await fetch('/api/admin/add-admin', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          firebaseUid: user.uid, 
          email: user.email, 
          displayName, 
          role 
        }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setSuccess(true);
        setTimeout(() => {
          router.push('/admin/dashboard');
        }, 2000);
      } else {
        setError(data.message || 'Failed to add admin');
      }
    } catch (err: any) {
      if (err.code === 'auth/email-already-in-use') {
        setError('Email is already in use');
      } else if (err.code === 'auth/weak-password') {
        setError('Password is too weak');
      } else if (err.code === 'auth/invalid-email') {
        setError('Invalid email address');
      } else {
        setError(err.message || 'Failed to create admin user');
      }
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <>
        <Head>
          <title>Admin Added | FutureLabs</title>
        </Head>
        <div className="min-h-screen bg-gray-900 flex flex-col justify-center items-center py-12 sm:px-6 lg:px-8">
          <div className="flex items-center mb-8">
            <BrandLogo size={40} />
            <span className="ml-2 text-3xl font-bold text-gray-100">FutureLabs Admin</span>
          </div>
          
          <Card className="max-w-md w-full">
            <div className="text-center">
              <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100 mb-4">
                <svg className="h-8 w-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              
              <h2 className="text-2xl font-bold text-gray-100 mb-4">
                Admin Added Successfully!
              </h2>
              
              <p className="text-gray-300 mb-6">
                The new admin has been created. Redirecting to dashboard...
              </p>
              
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
            </div>
          </Card>
        </div>
      </>
    );
  }

  return (
    <AdminProtectedRoute requireSuperAdmin={true}>
      <Head>
        <title>Add Admin | FutureLabs</title>
      </Head>
      <div className="min-h-screen bg-gray-900">
        {/* Header */}
        <div className="bg-gray-800 border-b border-gray-700">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-4">
              <div className="flex items-center">
                <BrandLogo size={32} />
                <span className="ml-2 text-xl font-bold text-gray-100">FutureLabs Admin</span>
              </div>
              <Button
                variant="outline"
                onClick={() => router.push('/admin/dashboard')}
              >
                Back to Dashboard
              </Button>
            </div>
          </div>
        </div>

        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-100 mb-2">
                Add New Admin
              </h2>
              <p className="text-gray-400">
                Create a new Firebase user and grant them admin access.
              </p>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-md p-4 mb-6">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm text-blue-800">
                    <strong>Note:</strong> This will create a new Firebase user account and automatically 
                    grant them admin privileges. The user will be able to sign in immediately.
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleAddAdmin} className="space-y-6">
              <Input
                id="email"
                name="email"
                type="email"
                label="Email Address"
                placeholder="admin@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              
              <div>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  label="Password"
                  placeholder="Enter a secure password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <p className="mt-1 text-sm text-gray-400">
                  Password must be at least 6 characters long
                </p>
              </div>
              
              <Input
                id="displayName"
                name="displayName"
                type="text"
                label="Display Name"
                placeholder="John Doe"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
              
              <Select
                id="role"
                label="Admin Role"
                value={role}
                onChange={(value) => setRole(value)}
                options={[
                  { value: 'admin', label: 'Admin - Can manage users' },
                  { value: 'super_admin', label: 'Super Admin - Can manage users and admins' }
                ]}
              />

              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-yellow-800">
                      <strong>Role Permissions:</strong><br />
                      • Admin: Can approve/reject users<br />
                      • Super Admin: Can manage users AND create/remove other admins
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="flex space-x-4">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => router.push('/admin/dashboard')}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={loading}
                >
                  {loading ? 'Adding Admin...' : 'Add Admin'}
                </Button>
              </div>
            </form>
            
            {error && (
              <div className="mt-4 bg-red-50 border border-red-200 rounded-md p-4">
                <p className="text-sm text-red-800">{error}</p>
              </div>
            )}
          </Card>
        </div>
      </div>
    </AdminProtectedRoute>
  );
};

export default AddAdminPage;