import type { NextApiRequest, NextApiResponse } from 'next';
import { createUser, createAdmin, getUserByFirebaseUid, getAdminByFirebaseUid, updateUser } from '../../../lib/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const { firebaseUid, email, displayName, role = 'admin' } = req.body || {};
  
  if (!firebaseUid || !email) {
    return res.status(400).json({ message: 'Firebase UID and email are required' });
  }

  if (!['admin', 'super_admin'].includes(role)) {
    return res.status(400).json({ message: 'Invalid role. Must be admin or super_admin' });
  }

  try {
    // Check if admin already exists
    const existingAdmin = await getAdminByFirebaseUid(firebaseUid);
    if (existingAdmin) {
      return res.status(409).json({ 
        message: 'User is already an admin' 
      });
    }

    // Check if user exists in users table
    let existingUser = await getUserByFirebaseUid(firebaseUid);
    
    if (!existingUser) {
      // Create the user in users table since they don't exist yet
      await createUser({
        firebaseUid,
        email,
        displayName: displayName || email.split('@')[0],
        approved: true,
        role: role as 'admin' | 'super_admin',
        isAdmin: true
      });
    } else {
      // Update existing user to be admin
      await updateUser(existingUser.id!, {
        role: role as 'admin' | 'super_admin',
        isAdmin: true,
        approved: true,
        approvedAt: new Date() as any
      });
    }

    // Create new admin
    const adminId = await createAdmin({
      firebaseUid,
      email,
      role: role as 'admin' | 'super_admin',
      isSuperAdmin: role === 'super_admin'
    });

    return res.status(200).json({ 
      success: true,
      message: 'Admin created successfully',
      admin: {
        id: adminId,
        firebaseUid,
        email,
        role,
        isSuperAdmin: role === 'super_admin'
      }
    });
  } catch (e: any) {
    console.error('Add admin error:', e);
    return res.status(500).json({ message: 'Server error: ' + e.message });
  }
}