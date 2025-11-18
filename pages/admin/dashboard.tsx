import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Button from '../../components/dashboard/ui/Button';
import Card from '../../components/dashboard/ui/Card';
import BrandLogo from '../../components/BrandLogo';
import AdminProtectedRoute from '../../components/AdminProtectedRoute';

interface PendingUser {
  id: number;
  firebaseUid: string;
  email: string;
  displayName: string;
  approved: boolean;
  createdAt: string;
  approvedAt: string | null;
}

interface AdminUser {
  id: number;
  firebaseUid: string;
  email: string;
  role: string;
  isSuperAdmin: boolean;
  createdAt: string;
}

const AdminDashboard: React.FC = () => {
  const router = useRouter();
  const [users, setUsers] = useState<PendingUser[]>([]);
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingUser, setProcessingUser] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'users' | 'admins'>('users');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    await Promise.all([fetchUsers(), fetchAdmins()]);
    setLoading(false);
  };

  const fetchUsers = async () => {
    try {
      const response = await fetch('/api/admin/pending-users');
      const data = await response.json();
      setUsers(data.users || []);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    }
  };

  const fetchAdmins = async () => {
    try {
      const response = await fetch('/api/admin/list-admins');
      const data = await response.json();
      setAdmins(data.admins || []);
    } catch (error) {
      console.error('Failed to fetch admins:', error);
    }
  };

  const handleUserApproval = async (userId: number, approve: boolean) => {
    setProcessingUser(userId);
    try {
      const response = await fetch('/api/admin/approve-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, approve }),
      });
      
      if (response.ok) {
        await fetchUsers();
      } else {
        console.error('Failed to update user approval status');
      }
    } catch (error) {
      console.error('Error updating user:', error);
    } finally {
      setProcessingUser(null);
    }
  };

  const handlePromoteAdmin = async (adminId: number) => {
    try {
      const response = await fetch('/api/admin/promote-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId }),
      });
      
      if (response.ok) {
        await fetchAdmins();
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to promote admin');
      }
    } catch (error) {
      console.error('Error promoting admin:', error);
      alert('Failed to promote admin');
    }
  };

  const handleRemoveAdmin = async (adminId: number) => {
    if (!confirm('Are you sure you want to remove this admin? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await fetch('/api/admin/remove-admin', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId }),
      });
      
      if (response.ok) {
        await fetchAdmins();
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to remove admin');
      }
    } catch (error) {
      console.error('Error removing admin:', error);
      alert('Failed to remove admin');
    }
  };

  const formatDate = (date: any) => {
    if (!date) return 'N/A';
    
    // Handle Firestore Timestamp objects
    if (date?.seconds) {
      return new Date(date.seconds * 1000).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
    
    // Handle regular date strings/objects
    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) return 'Invalid Date';
    
    return dateObj.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const pendingUsers = users.filter(user => !user.approved);
  const approvedUsers = users.filter(user => user.approved);

  return (
    <AdminProtectedRoute>
      <Head>
        <title>Admin Dashboard | FutureLabs</title>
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
              <div className="flex items-center space-x-4">
                <Button
                  variant="outline"
                  onClick={() => router.push('/dashboard')}
                >
                  Back to Dashboard
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    // Sign out logic here
                    router.push('/dashboard/sign-in');
                  }}
                >
                  Sign Out
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Tab Navigation */}
          <div className="mb-8">
            <nav className="flex space-x-8">
              <button
                onClick={() => setActiveTab('users')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'users'
                    ? 'border-blue-500 text-blue-400'
                    : 'border-transparent text-gray-400 hover:text-gray-300 hover:border-gray-300'
                }`}
              >
                User Management
                {pendingUsers.length > 0 && (
                  <span className="ml-2 bg-red-100 text-red-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                    {pendingUsers.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab('admins')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'admins'
                    ? 'border-blue-500 text-blue-400'
                    : 'border-transparent text-gray-400 hover:text-gray-300 hover:border-gray-300'
                }`}
              >
                Admin Management
              </button>
            </nav>
          </div>

          {/* User Management Tab */}
          {activeTab === 'users' && (
            <div className="space-y-8">
              {/* Pending Users */}
              <div>
                <h2 className="text-xl font-semibold text-gray-100 mb-4">
                  Pending Approval ({pendingUsers.length})
                </h2>
                {pendingUsers.length === 0 ? (
                  <Card>
                    <p className="text-gray-400 text-center py-8">No pending user approvals</p>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {pendingUsers.map((user) => (
                      <Card key={user.id}>
                        <div className="flex justify-between items-center">
                          <div>
                            <h3 className="text-lg font-medium text-gray-100">{user.displayName}</h3>
                            <p className="text-gray-400">{user.email}</p>
                            <p className="text-sm text-gray-500">
                              Registered: {formatDate(user.createdAt)}
                            </p>
                          </div>
                          <div className="flex space-x-2">
                            <Button
                              onClick={() => handleUserApproval(user.id, true)}
                              disabled={processingUser === user.id}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              {processingUser === user.id ? 'Processing...' : 'Approve'}
                            </Button>
                            <Button
                              onClick={() => handleUserApproval(user.id, false)}
                              disabled={processingUser === user.id}
                              variant="outline"
                              className="border-red-600 text-red-400 hover:bg-red-600 hover:text-white"
                            >
                              Reject
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>

              {/* Approved Users */}
              <div>
                <h2 className="text-xl font-semibold text-gray-100 mb-4">
                  Approved Users ({approvedUsers.length})
                </h2>
                {approvedUsers.length === 0 ? (
                  <Card>
                    <p className="text-gray-400 text-center py-8">No approved users yet</p>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {approvedUsers.map((user) => (
                      <Card key={user.id}>
                        <div className="flex justify-between items-center">
                          <div>
                            <h3 className="text-lg font-medium text-gray-100">{user.displayName}</h3>
                            <p className="text-gray-400">{user.email}</p>
                            <p className="text-sm text-gray-500">
                              Approved: {user.approvedAt ? formatDate(user.approvedAt) : 'N/A'}
                            </p>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              Approved
                            </span>
                            <Button
                              onClick={() => handleUserApproval(user.id, false)}
                              variant="outline"
                              className="border-red-600 text-red-400 hover:bg-red-600 hover:text-white"
                              size="sm"
                            >
                              Revoke
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Admin Management Tab */}
          {activeTab === 'admins' && (
            <div className="space-y-8">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold text-gray-100">
                  Admin Management ({admins.length})
                </h2>
                <Button
                  onClick={() => router.push('/admin/add-admin')}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  Add New Admin
                </Button>
              </div>

              {admins.length === 0 ? (
                <Card>
                  <p className="text-gray-400 text-center py-8">No admins found</p>
                </Card>
              ) : (
                <div className="space-y-4">
                  {admins.map((admin) => (
                    <Card key={admin.id}>
                      <div className="flex justify-between items-center">
                        <div>
                          <h3 className="text-lg font-medium text-gray-100">{admin.email}</h3>
                          <div className="flex items-center space-x-2 mt-1">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              admin.isSuperAdmin 
                                ? 'bg-purple-100 text-purple-800' 
                                : 'bg-blue-100 text-blue-800'
                            }`}>
                              {admin.isSuperAdmin ? 'Super Admin' : 'Admin'}
                            </span>
                          </div>
                          <p className="text-sm text-gray-500 mt-1">
                            Added: {formatDate(admin.createdAt)}
                          </p>
                        </div>
                        {!admin.isSuperAdmin && (
                          <div className="flex space-x-2">
                            <Button
                              onClick={() => handlePromoteAdmin(admin.id)}
                              variant="outline"
                              className="border-purple-600 text-purple-400 hover:bg-purple-600 hover:text-white"
                              size="sm"
                            >
                              Promote
                            </Button>
                            <Button
                              onClick={() => handleRemoveAdmin(admin.id)}
                              variant="outline"
                              className="border-red-600 text-red-400 hover:bg-red-600 hover:text-white"
                              size="sm"
                            >
                              Remove
                            </Button>
                          </div>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </AdminProtectedRoute>
  );
};

export default AdminDashboard;