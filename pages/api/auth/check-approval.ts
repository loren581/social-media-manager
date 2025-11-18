import type { NextApiRequest, NextApiResponse } from 'next';
import { getUserByFirebaseUid, formatDate } from '../../../lib/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const { uid } = req.body || {};
  
  if (!uid) {
    return res.status(400).json({ message: 'Firebase UID required' });
  }

  try {
    // TODO: Verify Firebase ID token on client side before calling this endpoint
    // For now, we trust the client to send valid Firebase UID

    const user = await getUserByFirebaseUid(uid);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.status(200).json({ 
      approved: user.approved,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        createdAt: user.createdAt,
        approvedAt: user.approvedAt
      }
    });
  } catch (e: any) {
    console.error('Check approval error:', e);
    return res.status(500).json({ message: 'Server error' });
  }
}