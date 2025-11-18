import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import Button from '../../components/dashboard/ui/Button';
import Card from '../../components/dashboard/ui/Card';

interface PendingUser {
  id: number;
  firebaseUid: string;
  email: string;
  displayName: string;
  approved: boolean;
  createdAt: string;
  approvedAt: string | null;
}

const AdminUsersPage: React.FC = () => {
  const [users, setUsers] = useState<PendingUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingUser, setProcessingUser] = useState<number | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await fetch('/api/admin/pending-users');
      const data = await response.json();
      setUsers(data.users || []);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApproval = async (userId: number, approve: boolean) => {
    setProcessingUser(userId);
    try {
      const response = await fetch('/api/admin/approve-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, approve }),
      });
      
      if (response.ok) {
        await fetchUsers(); // Refresh the list
      } else {
        console.error('Failed to update user approval status');
      }
    } catch (error) {
      console.error('Error updating user:', error);
    } finally {
      setProcessingUser(null);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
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
    <>
      <Head>
        <title>User Management | FutureLabs Admin</title>
      </Head>
      <div className="min-h-screen bg-gray-900 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-100">User Management</h1>
            <p className="text-gray-400 mt-2">Manage user registrations and approvals</p>
          </div>

          {/* Pending Users */}
          <div className="mb-8">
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
                          onClick={() => handleApproval(user.id, true)}
                          disabled={processingUser === user.id}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          {processingUser === user.id ? 'Processing...' : 'Approve'}
                        </Button>
                        <Button
                          onClick={() => handleApproval(user.id, false)}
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
                      <div className="flex items-center">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Approved
                        </span>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default AdminUsersPage;