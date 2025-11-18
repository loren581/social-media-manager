import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  try {
    const metaAppId = process.env.META_APP_ID;
    const baseUrl = process.env.VERCEL_URL 
      ? `https://${process.env.VERCEL_URL}` 
      : 'http://localhost:3000';
    
    if (!metaAppId) {
      return res.status(500).json({ message: 'Meta App ID not configured' });
    }

    // Instagram Login API OAuth URL  
    const redirectUri = process.env.OAUTH_REDIRECT_URI;
    
    if (!redirectUri) {
      return res.status(500).json({ message: 'Redirect URI not configured' });
    }
    
    // Use exact scopes from your Meta App embed URL
    const scopes = [
      'instagram_business_basic',
      'instagram_business_manage_messages',
      'instagram_business_manage_comments',
      'instagram_business_content_publish',
      'instagram_business_manage_insights'
    ].join(',');

    // Generate random state for security
    const state = Math.random().toString(36).substring(2, 15);

    // Use exact format from your Meta App embed URL
    const oauthUrl = `https://www.instagram.com/oauth/authorize?` +
      `force_reauth=true&` +
      `client_id=${metaAppId}&` +
      `redirect_uri=${encodeURIComponent(redirectUri)}&` +
      `response_type=code&` +
      `scope=${encodeURIComponent(scopes)}`;

    // Store state temporarily (in production, use Redis or database)
    // For now, we'll include it in the response for the callback to verify
    
    return res.status(200).json({
      oauthUrl,
      state, // Return state so frontend can verify
      message: 'Instagram OAuth URL generated'
    });

  } catch (error: any) {
    console.error('OAuth URL generation error:', error);
    return res.status(500).json({ 
      message: 'Failed to generate OAuth URL',
      error: error.message 
    });
  }
}