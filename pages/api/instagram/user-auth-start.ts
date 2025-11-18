import type { NextApiRequest, NextApiResponse } from 'next';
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

    // Create OAuth URL for Facebook Graph API (for users)
    const scopes = [
      'instagram_basic',
      'instagram_content_publish',
      'pages_show_list',
      'pages_read_engagement'
    ].join(',');

    const state = Buffer.from(JSON.stringify({ firebaseUid })).toString('base64');
    
    const oauthUrl = `https://www.facebook.com/v18.0/dialog/oauth?` +
      `client_id=${metaAppId}&` +
      `redirect_uri=${encodeURIComponent(redirectUri)}&` +
      `scope=${scopes}&` +
      `response_type=code&` +
      `state=${state}`;

    return res.status(200).json({ 
      oauthUrl,
      message: 'Users connect via Facebook Pages → Instagram Business accounts',
      note: 'This is different from your admin Instagram Login API token'
    });

  } catch (error: any) {
    console.error('User auth start error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
}