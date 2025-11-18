import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const metaAppId = process.env.META_APP_ID;
  const metaAppSecret = process.env.META_APP_SECRET;

  if (!metaAppId || !metaAppSecret) {
    return res.status(500).json({ message: 'Meta configuration missing' });
  }

  try {
    // Step 1: Generate App Access Token for testing
    const appTokenResponse = await fetch(
      `https://graph.facebook.com/v18.0/oauth/access_token?` +
      `client_id=${metaAppId}&` +
      `client_secret=${metaAppSecret}&` +
      `grant_type=client_credentials`
    );

    const appTokenData = await appTokenResponse.json();

    if (!appTokenResponse.ok) {
      return res.status(400).json({
        message: 'Failed to get app access token',
        error: appTokenData
      });
    }

    // Return instructions for getting user token
    return res.status(200).json({
      message: 'Meta App connection successful!',
      appToken: appTokenData.access_token,
      instructions: {
        step1: 'Your Meta App is configured correctly',
        step2: 'To get a user access token, you need to go through Facebook OAuth',
        step3: 'Use this URL to get a user token:',
        oauthUrl: `https://www.facebook.com/v18.0/dialog/oauth?` +
          `client_id=${metaAppId}&` +
          `redirect_uri=https://developers.facebook.com/tools/explorer/&` +
          `scope=instagram_basic,instagram_content_publish,pages_show_list,pages_read_engagement&` +
          `response_type=code`,
        step4: 'Or use the Graph API Explorer at: https://developers.facebook.com/tools/explorer/',
        step5: 'Select your app, add permissions: instagram_basic,instagram_content_publish,pages_show_list,pages_read_engagement',
        step6: 'Generate a User Access Token and use that instead'
      },
      troubleshooting: {
        tokenIssue: 'The provided token appears to be invalid or expired',
        solutions: [
          '1. Get a fresh token from Graph API Explorer',
          '2. Ensure you have an Instagram Business Account connected to a Facebook Page',
          '3. Make sure the token has the required permissions',
          '4. Check if the token was generated for the correct app'
        ]
      }
    });

  } catch (error: any) {
    return res.status(500).json({
      message: 'Error testing Meta configuration',
      error: error.message
    });
  }
}