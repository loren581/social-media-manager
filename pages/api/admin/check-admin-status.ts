import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminByFirebaseUid } from '../../../lib/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const { firebaseUid } = req.body || {};
  
  if (!firebaseUid) {
    return res.status(400).json({ message: 'Firebase UID required' });
  }

  try {
    const admin = await getAdminByFirebaseUid(firebaseUid);
    
    if (!admin) {
      return res.status(200).json({ isAdmin: false, admin: null });
    }

    return res.status(200).json({
      isAdmin: true,
      admin: {
        id: admin.id,
        firebaseUid: admin.firebaseUid,
        email: admin.email,
        role: admin.role,
        isSuperAdmin: admin.isSuperAdmin,
      }
    });
  } catch (e: any) {
    console.error('Check admin status error:', e);
    return res.status(500).json({ message: 'Server error' });
  }
}