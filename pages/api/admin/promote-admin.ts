import type { NextApiRequest, NextApiResponse } from 'next';
import { requireSuperAdmin } from '../../../lib/adminAuth';

export default requireSuperAdmin(async (req, res, admin) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const { adminId } = req.body || {};
  
  if (!adminId) {
    return res.status(400).json({ message: 'Admin ID is required' });
  }

  try {
    const { getPool } = require('../../../lib/db');
    const pool = getPool();
    const client = await pool.connect();
    
    try {
      // Check if admin exists and get their details
      const { rows: adminCheck } = await client.query(
        'SELECT firebase_uid, role, is_super_admin FROM admins WHERE id = $1',
        [adminId]
      );

      if (!adminCheck.length) {
        return res.status(404).json({ message: 'Admin not found' });
      }

      const targetAdmin = adminCheck[0];

      // Check if already super admin
      if (targetAdmin.is_super_admin) {
        return res.status(400).json({ 
          message: 'User is already a super admin' 
        });
      }

      // Promote to super admin
      await client.query(
        'UPDATE admins SET role = $1, is_super_admin = $2 WHERE id = $3',
        ['super_admin', true, adminId]
      );

      // Update the user's role in firebase_users table
      await client.query(
        'UPDATE firebase_users SET role = $1 WHERE firebase_uid = $2',
        ['super_admin', targetAdmin.firebase_uid]
      );

      return res.status(200).json({ 
        success: true,
        message: 'Admin promoted to super admin successfully'
      });
      
    } finally {
      client.release();
    }
  } catch (e: any) {
    console.error('Promote admin error:', e);
    return res.status(500).json({ message: 'Server error' });
  }
});