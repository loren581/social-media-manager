import type { NextApiRequest, NextApiResponse } from 'next';
import { getAllUsers, updateUser } from '../../../lib/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const { userId, approve } = req.body || {};
  
  if (!userId || typeof approve !== 'boolean') {
    return res.status(400).json({ message: 'User ID and approval status required' });
  }

  try {
    // Find user by ID (need to get all users and find by ID since we can't query by doc ID directly)
    const allUsers = await getAllUsers();
    const user = allUsers.find(u => u.id === userId);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Update user approval status
    await updateUser(userId, {
      approved: approve,
      approvedAt: approve ? new Date() as any : undefined, // Firestore will convert to Timestamp
    });

    return res.status(200).json({ 
      success: true,
      message: `User ${approve ? 'approved' : 'rejected'} successfully`,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        approved: approve
      }
    });
  } catch (e: any) {
    console.error('Approve user error:', e);
    return res.status(500).json({ message: 'Server error' });
  }
}