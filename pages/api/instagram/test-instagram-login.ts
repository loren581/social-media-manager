import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  
  if (!token) {
    return res.status(400).json({ message: 'Token not configured' });
  }

  try {
    // For Instagram Login API, we need to test different endpoints
    
    // Test 1: Try Instagram-specific user endpoint
    const userResponse = await fetch(
      `https://graph.instagram.com/me?fields=id,username&access_token=${token}`
    );
    
    let userData;
    if (userResponse.ok) {
      userData = await userResponse.json();
    } else {
      // If Instagram endpoint fails, try Facebook Graph API
      const fbUserResponse = await fetch(
        `https://graph.facebook.com/v18.0/me?access_token=${token}`
      );
      userData = await fbUserResponse.json();
    }

    // Test 2: Check token permissions (Facebook Graph API method)
    const permissionsResponse = await fetch(
      `https://graph.facebook.com/v18.0/me/permissions?access_token=${token}`
    );
    const permissions = await permissionsResponse.json();

    // Test 3: Try to get Instagram account info
    const igResponse = await fetch(
      `https://graph.instagram.com/me?fields=id,username,account_type,media_count&access_token=${token}`
    );
    
    let igData;
    if (igResponse.ok) {
      igData = await igResponse.json();
    } else {
      igData = { error: await igResponse.json() };
    }

    return res.status(200).json({
      message: 'Instagram Login API Token Test',
      tokenFormat: {
        startsWithIG: token.startsWith('IG'),
        startsWithEAA: token.startsWith('EAA'),
        length: token.length
      },
      tests: {
        userInfo: userData,
        permissions: permissions.data || permissions.error || 'No permissions data',
        instagramAccount: igData
      },
      diagnosis: {
        tokenType: token.startsWith('IG') ? 'Instagram API Token' : 'Facebook Graph API Token',
        recommendation: token.startsWith('IG') 
          ? 'Use Instagram Graph endpoints' 
          : 'Use Facebook Graph endpoints',
        nextSteps: [
          '1. If this is Instagram Login API, tokens should start with IG',
          '2. If this is Facebook Graph API, tokens should start with EAA',
          '3. Try regenerating token with correct API type',
          '4. Ensure you have instagram_business_content_publish permission'
        ]
      }
    });

  } catch (error: any) {
    return res.status(500).json({
      message: 'Test failed',
      error: error.message,
      tokenInfo: {
        provided: !!token,
        format: token ? token.substring(0, 10) + '...' : 'none'
      }
    });
  }
}