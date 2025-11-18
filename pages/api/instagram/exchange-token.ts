import type { NextApiRequest, NextApiResponse } from 'next';
import { InstagramLoginAPI } from '../../../lib/instagram-api';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({ message: 'Authorization code required' });
    }

    const metaAppId = process.env.META_APP_ID;
    const metaAppSecret = process.env.META_APP_SECRET;
    const redirectUri = process.env.OAUTH_REDIRECT_URI;

    if (!metaAppId || !metaAppSecret || !redirectUri) {
      return res.status(500).json({ message: 'Meta app credentials not configured' });
    }

    // Step 1: Exchange code for short-lived token
    const tokenParams = new URLSearchParams({
      client_id: metaAppId,
      client_secret: metaAppSecret,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri,
      code: code,
    });

    const tokenResponse = await fetch('https://api.instagram.com/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: tokenParams.toString(),
    });

    if (!tokenResponse.ok) {
      const error = await tokenResponse.json();
      throw new Error(`Token exchange failed: ${error.error_description || tokenResponse.statusText}`);
    }

    const tokenData = await tokenResponse.json();
    const { access_token, user_id } = tokenData;

    // Step 2: Get user info using the new token
    const instagramAPI = new InstagramLoginAPI(access_token);
    const userInfo = await instagramAPI.getUser();

    // Step 3: Test publishing capabilities
    const capabilities = await instagramAPI.testPublishCapabilities();

    return res.status(200).json({
      success: true,
      token: access_token,
      userInfo: {
        id: userInfo.id,
        username: userInfo.username,
        account_type: userInfo.account_type,
        media_count: userInfo.media_count,
      },
      capabilities,
      message: 'Instagram account connected successfully!',
      next_steps: [
        'Token obtained and verified',
        'User can now schedule posts to their Instagram account',
        'Store this token securely for future API calls'
      ]
    });

  } catch (error: any) {
    console.error('Token exchange error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to connect Instagram account',
      error: error.message,
      troubleshooting: [
        'Verify Meta app credentials are correct',
        'Check that Instagram account is Business or Creator type',
        'Ensure proper OAuth redirect URI configuration'
      ]
    });
  }
}