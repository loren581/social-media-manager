import type { NextApiRequest, NextApiResponse } from 'next';
import { getAllUsers, formatDate } from '../../../lib/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  try {
    const allUsers = await getAllUsers();
    
    const users = allUsers.map(user => ({
      id: user.id,
      firebaseUid: user.firebaseUid,
      email: user.email,
      displayName: user.displayName,
      approved: user.approved,
      createdAt: user.createdAt?.toDate?.() || user.createdAt,
      approvedAt: user.approvedAt?.toDate?.() || user.approvedAt
    }));

    return res.status(200).json({ users });
  } catch (e: any) {
    console.error('Get pending users error:', e);
    return res.status(500).json({ message: 'Server error' });
  }
}