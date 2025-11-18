import type { NextApiRequest, NextApiResponse } from 'next';
import { createUser, getUserByFirebaseUid, getUserByEmail } from '../../../lib/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const { uid, email, displayName } = req.body || {};
  
  if (!uid || !email || !displayName) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  try {
    // TODO: Verify Firebase ID token on client side before calling this endpoint
    // For now, we trust the client to send valid Firebase UID

    // Check if user already exists by Firebase UID or email
    const existingByUid = await getUserByFirebaseUid(uid);
    const existingByEmail = await getUserByEmail(email);
    
    if (existingByUid || existingByEmail) {
      const existing = existingByUid || existingByEmail;
      return res.status(409).json({ 
        message: 'User already exists',
        approved: existing!.approved 
      });
    }

    // Create new user with approved = false
    await createUser({
      firebaseUid: uid,
      email,
      displayName,
      approved: false,
      role: 'user',
      isAdmin: false
    });

    return res.status(200).json({ 
      success: true, 
      message: 'User registered successfully. Awaiting admin approval.',
      approved: false 
    });
  } catch (e: any) {
    console.error('Firebase signup error:', e);
    return res.status(500).json({ message: 'Server error' });
  }
}