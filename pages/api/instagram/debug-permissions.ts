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
    // Check token permissions
    const permissionsResponse = await fetch(
      `https://graph.facebook.com/v18.0/me/permissions?access_token=${token}`
    );
    const permissions = await permissionsResponse.json();

    // Check user info with more fields
    const userResponse = await fetch(
      `https://graph.facebook.com/v18.0/me?fields=id,name,email&access_token=${token}`
    );
    const user = await userResponse.json();

    // Check accounts with more detailed fields
    const accountsResponse = await fetch(
      `https://graph.facebook.com/v18.0/me/accounts?fields=id,name,access_token,category,tasks,instagram_business_account{id,username,name,profile_picture_url}&access_token=${token}`
    );
    const accounts = await accountsResponse.json();

    // Try direct Instagram accounts endpoint
    const igAccountsResponse = await fetch(
      `https://graph.facebook.com/v18.0/me?fields=instagram_business_account&access_token=${token}`
    );
    const igAccounts = await igAccountsResponse.json();

    return res.status(200).json({
      debug: {
        tokenValid: true,
        user,
        permissions: permissions.data || [],
        accounts: accounts.data || [],
        directIgAccounts: igAccounts,
        requiredPermissions: [
          'instagram_basic',
          'instagram_content_publish', 
          'pages_show_list',
          'pages_read_engagement'
        ],
        troubleshooting: {
          step1: 'Check if you have the required permissions above',
          step2: 'Ensure you are an admin of the Facebook Page',
          step3: 'Make sure Instagram Business Account is connected to the Page',
          step4: 'Try regenerating token with all required scopes in Graph API Explorer'
        }
      }
    });

  } catch (error: any) {
    return res.status(500).json({
      message: 'Debug failed',
      error: error.message
    });
  }
}