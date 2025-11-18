import type { NextApiRequest, NextApiResponse } from 'next';
import { requireSuperAdmin } from '../../../lib/adminAuth';

export default requireSuperAdmin(async (req, res, admin) => {
  if (req.method !== 'DELETE') {
    res.setHeader('Allow', ['DELETE']);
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
        'SELECT firebase_uid, is_super_admin FROM admins WHERE id = $1',
        [adminId]
      );

      if (!adminCheck.length) {
        return res.status(404).json({ message: 'Admin not found' });
      }

      const targetAdmin = adminCheck[0];

      // Prevent removing super admins (only super admins can remove other super admins)
      if (targetAdmin.is_super_admin) {
        return res.status(403).json({ 
          message: 'Cannot remove super admin. Contact system administrator.' 
        });
      }

      // Prevent self-removal
      if (targetAdmin.firebase_uid === admin.firebaseUid) {
        return res.status(403).json({ 
          message: 'Cannot remove yourself as admin' 
        });
      }

      // Remove from admins table
      await client.query('DELETE FROM admins WHERE id = $1', [adminId]);

      // Update the user's role in firebase_users table
      await client.query(
        'UPDATE firebase_users SET role = $1, is_admin = $2 WHERE firebase_uid = $3',
        ['user', false, targetAdmin.firebase_uid]
      );

      return res.status(200).json({ 
        success: true,
        message: 'Admin removed successfully'
      });
      
    } finally {
      client.release();
    }
  } catch (e: any) {
    console.error('Remove admin error:', e);
    return res.status(500).json({ message: 'Server error' });
  }
});