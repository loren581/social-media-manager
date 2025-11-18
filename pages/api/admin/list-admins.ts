import type { NextApiRequest, NextApiResponse } from 'next';
import { getAllAdmins } from '../../../lib/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  try {
    const allAdmins = await getAllAdmins();
    
    const admins = allAdmins.map(admin => ({
      id: admin.id,
      firebaseUid: admin.firebaseUid,
      email: admin.email,
      role: admin.role,
      isSuperAdmin: admin.isSuperAdmin,
      createdAt: admin.createdAt?.toDate?.() || admin.createdAt,
      createdBy: admin.createdBy
    }));

    return res.status(200).json({ admins });
  } catch (e: any) {
    console.error('List admins error:', e);
    return res.status(500).json({ 
      message: 'Server error',
      error: e.message,
      stack: e.stack 
    });
  }
}