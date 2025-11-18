import type { NextApiRequest, NextApiResponse } from 'next';
import { 
  getUserByFirebaseUid, 
  createUser, 
  createAdmin, 
  getAdminCount, 
  updateUser 
} from '../../../lib/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const { firebaseUid, email } = req.body || {};
  
  if (!firebaseUid || !email) {
    return res.status(400).json({ message: 'Firebase UID and email are required' });
  }

  try {
    // Check if any admin already exists
    const adminCount = await getAdminCount();
    
    if (adminCount > 0) {
      return res.status(403).json({ 
        message: 'Admin setup is disabled. At least one admin already exists.' 
      });
    }

    // Check if the Firebase UID exists in users collection
    let user = await getUserByFirebaseUid(firebaseUid);
    
    if (!user) {
      // Create user if they don't exist (they signed up with Firebase but not in our system)
      const userId = await createUser({
        firebaseUid,
        email,
        displayName: email.split('@')[0], // Use email prefix as display name
        approved: false,
        role: 'user',
        isAdmin: false
      });
      user = await getUserByFirebaseUid(firebaseUid);
    }

    if (!user) {
      return res.status(404).json({ 
        message: 'Failed to create or find user record.' 
      });
    }

    // Create the first admin (super admin)
    await createAdmin({
      firebaseUid,
      email,
      role: 'super_admin',
      isSuperAdmin: true
    });

    // Update the user's role and approval status
    await updateUser(user.id!, {
      role: 'super_admin',
      isAdmin: true,
      approved: true,
      approvedAt: new Date() as any // Firestore will convert to Timestamp
    });

    return res.status(200).json({ 
      success: true,
      message: 'Super admin created successfully',
      admin: {
        firebaseUid,
        email,
        role: 'super_admin',
        isSuperAdmin: true
      }
    });
  } catch (e: any) {
    console.error('Setup admin error:', e);
    return res.status(500).json({ message: 'Server error' });
  }
}