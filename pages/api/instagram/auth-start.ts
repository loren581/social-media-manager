import type { NextApiRequest, NextApiResponse } from 'next';
import { MetaAPI } from '../../../lib/meta';
import { getUserByFirebaseUid } from '../../../lib/firestore';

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
    // Verify user exists
    const user = await getUserByFirebaseUid(firebaseUid);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const metaAppId = process.env.META_APP_ID;
    const redirectUri = process.env.OAUTH_REDIRECT_URI;

    if (!metaAppId || !redirectUri) {
      return res.status(500).json({ message: 'Meta configuration missing' });
    }

    const metaAPI = new MetaAPI(metaAppId, ''); // Don't need secret for OAuth URL
    
    // Include user ID in state for callback
    const state = Buffer.from(JSON.stringify({ firebaseUid })).toString('base64');
    const oauthUrl = metaAPI.generateOAuthUrl(redirectUri, state);

    return res.status(200).json({ oauthUrl });
  } catch (error: any) {
    console.error('Auth start error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
}