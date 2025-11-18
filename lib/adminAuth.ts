import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminByFirebaseUid } from './firestore';

export interface AdminUser {
  id: string;
  firebaseUid: string;
  email: string;
  role: 'admin' | 'super_admin';
  isSuperAdmin: boolean;
}

export async function verifyAdminAuth(req: NextApiRequest): Promise<AdminUser | null> {
  try {
    // For now, skip Firebase token verification since we removed Admin SDK
    // In a production app, you would verify the Firebase ID token here
    // For this implementation, we'll rely on client-side auth state
    
    // TODO: Implement proper Firebase ID token verification
    // This is a security concern - admin endpoints are currently not properly protected
    const firebaseUid = 'placeholder_uid'; // This should come from verified Firebase token

    // Check if user is an admin
    const admin = await getAdminByFirebaseUid(firebaseUid);
    
    if (!admin) {
      return null;
    }

    return {
      id: admin.id!,
      firebaseUid: admin.firebaseUid,
      email: admin.email,
      role: admin.role,
      isSuperAdmin: admin.isSuperAdmin,
    };
  } catch (error) {
    console.error('Admin auth verification error:', error);
    return null;
  }
}

export function requireAdmin(handler: (req: NextApiRequest, res: NextApiResponse, admin: AdminUser) => Promise<void>) {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    const admin = await verifyAdminAuth(req);
    
    if (!admin) {
      return res.status(401).json({ message: 'Admin authentication required' });
    }
    
    return handler(req, res, admin);
  };
}

export function requireSuperAdmin(handler: (req: NextApiRequest, res: NextApiResponse, admin: AdminUser) => Promise<void>) {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    const admin = await verifyAdminAuth(req);
    
    if (!admin) {
      return res.status(401).json({ message: 'Admin authentication required' });
    }
    
    if (!admin.isSuperAdmin) {
      return res.status(403).json({ message: 'Super admin privileges required' });
    }
    
    return handler(req, res, admin);
  };
}

// Check if user has admin privileges (for client-side)
export async function checkAdminStatus(firebaseUid: string): Promise<AdminUser | null> {
  try {
    const response = await fetch('/api/admin/check-admin-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ firebaseUid }),
    });
    
    if (!response.ok) {
      return null;
    }
    
    const data = await response.json();
    
    if (!data.isAdmin) {
      return null;
    }
    
    return data.admin;
  } catch (error) {
    console.error('Check admin status error:', error);
    return null;
  }
}