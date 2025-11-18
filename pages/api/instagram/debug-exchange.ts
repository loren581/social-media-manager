import type { NextApiRequest, NextApiResponse } from 'next';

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

    // Debug configuration
    const debugInfo = {
      hasCode: !!code,
      codeLength: code?.length,
      codeStart: code?.substring(0, 20) + '...',
      config: {
        hasAppId: !!metaAppId,
        hasAppSecret: !!metaAppSecret,
        hasRedirectUri: !!redirectUri,
        appId: metaAppId,
        redirectUri: redirectUri
      }
    };

    if (!metaAppId || !metaAppSecret || !redirectUri) {
      return res.status(500).json({ 
        message: 'Configuration missing',
        debug: debugInfo
      });
    }

    // Step 1: Try token exchange with detailed logging
    const tokenParams = new URLSearchParams({
      client_id: metaAppId,
      client_secret: metaAppSecret,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri,
      code: code,
    });

    console.log('Token exchange request:', {
      url: 'https://api.instagram.com/oauth/access_token',
      params: {
        client_id: metaAppId,
        client_secret: metaAppSecret?.substring(0, 10) + '...',
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
        code: code?.substring(0, 20) + '...'
      }
    });

    const tokenResponse = await fetch('https://api.instagram.com/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: tokenParams.toString(),
    });

    const responseText = await tokenResponse.text();
    
    console.log('Token exchange response:', {
      status: tokenResponse.status,
      statusText: tokenResponse.statusText,
      headers: Object.fromEntries(tokenResponse.headers.entries()),
      body: responseText
    });

    if (!tokenResponse.ok) {
      let errorData;
      try {
        errorData = JSON.parse(responseText);
      } catch {
        errorData = { error: responseText };
      }

      return res.status(400).json({
        message: 'Token exchange failed',
        debug: debugInfo,
        response: {
          status: tokenResponse.status,
          statusText: tokenResponse.statusText,
          error: errorData
        }
      });
    }

    const tokenData = JSON.parse(responseText);
    
    return res.status(200).json({
      message: 'Token exchange debug successful',
      debug: debugInfo,
      tokenData: {
        hasAccessToken: !!tokenData.access_token,
        hasUserId: !!tokenData.user_id,
        tokenStart: tokenData.access_token?.substring(0, 20) + '...',
        userId: tokenData.user_id
      }
    });

  } catch (error: any) {
    console.error('Debug token exchange error:', error);
    return res.status(500).json({
      message: 'Debug failed',
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack
      }
    });
  }
}