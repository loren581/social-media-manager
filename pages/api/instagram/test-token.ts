import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  
  if (!token) {
    return res.status(400).json({ 
      message: 'INSTAGRAM_ACCESS_TOKEN not configured in environment' 
    });
  }

  try {
    // Test 1: Get user info
    const userResponse = await fetch(`https://graph.facebook.com/v18.0/me?access_token=${token}`);
    const userData = await userResponse.json();

    if (!userResponse.ok) {
      return res.status(400).json({
        message: 'Token validation failed',
        error: userData
      });
    }

    // Test 2: Get Instagram accounts
    const accountsResponse = await fetch(
      `https://graph.facebook.com/v18.0/me/accounts?fields=id,name,instagram_business_account{id}&access_token=${token}`
    );
    const accountsData = await accountsResponse.json();

    // Test 3: Check token info
    const tokenInfoResponse = await fetch(
      `https://graph.facebook.com/v18.0/oauth/access_token_info?input_token=${token}&access_token=${token}`
    );
    const tokenInfo = await tokenInfoResponse.json();

    return res.status(200).json({
      message: 'Token is valid!',
      user: userData,
      accounts: accountsData,
      tokenInfo: tokenInfo,
      nextSteps: [
        '1. Your token is working correctly',
        '2. Create a Meta App at developers.facebook.com',
        '3. Add your Meta App credentials to environment variables',
        '4. Use the full OAuth flow for production users'
      ]
    });

  } catch (error: any) {
    return res.status(500).json({
      message: 'Error testing token',
      error: error.message
    });
  }
}