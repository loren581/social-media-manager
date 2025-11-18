import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  try {
    const metaAppId = process.env.META_APP_ID;
    const redirectUri = process.env.OAUTH_REDIRECT_URI;
    
    if (!metaAppId || !redirectUri) {
      return res.status(500).json({ 
        message: 'Configuration missing',
        metaAppId: !!metaAppId,
        redirectUri: !!redirectUri
      });
    }

    // Create the OAuth URL that should work
    const scopes = [
      'instagram_business_basic',
      'instagram_business_manage_messages', 
      'instagram_business_manage_comments',
      'instagram_business_content_publish',
      'instagram_business_manage_insights'
    ].join(',');

    const testOAuthUrl = `https://www.instagram.com/oauth/authorize?` +
      `force_reauth=true&` +
      `client_id=${metaAppId}&` +
      `redirect_uri=${encodeURIComponent(redirectUri)}&` +
      `response_type=code&` +
      `scope=${encodeURIComponent(scopes)}`;

    const yourEmbedUrl = `https://www.instagram.com/oauth/authorize?force_reauth=true&client_id=1815521856513240&redirect_uri=https://6686353fb533.ngrok-free.app/api/instagram/oauth-callback&response_type=code&scope=instagram_business_basic%2Cinstagram_business_manage_messages%2Cinstagram_business_manage_comments%2Cinstagram_business_content_publish%2Cinstagram_business_manage_insights`;

    return res.status(200).json({
      message: 'OAuth URL Debug',
      config: {
        metaAppId,
        redirectUri,
        scopes: scopes.split(',')
      },
      generatedUrl: testOAuthUrl,
      yourEmbedUrl: yourEmbedUrl,
      comparison: {
        clientIdMatch: testOAuthUrl.includes(metaAppId),
        redirectMatch: testOAuthUrl.includes(encodeURIComponent(redirectUri)),
        scopeMatch: testOAuthUrl.includes(encodeURIComponent(scopes))
      },
      issue: "The client_id in your embed URL (1815521856513240) doesn't match your Meta App ID (633775762902310)",
      solution: "Either update your Meta App settings or use the correct App ID"
    });

  } catch (error: any) {
    return res.status(500).json({
      message: 'Debug failed',
      error: error.message
    });
  }
}