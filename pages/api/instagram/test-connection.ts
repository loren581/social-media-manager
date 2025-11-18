import type { NextApiRequest, NextApiResponse } from 'next';
import { getIGAccountByUserId } from '../../../lib/firestore';
import { InstagramLoginAPI } from '../../../lib/instagram-api';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  // Verify worker authorization
  const authHeader = req.headers.authorization;
  const workerSecret = process.env.WORKER_SECRET;
  
  if (!workerSecret || authHeader !== `Bearer ${workerSecret}`) {
    return res.status(401).json({ message: 'Unauthorized test request' });
  }

  try {
    // Test the Instagram account from the failing posts
    const igAccountId = '24337999949205550';
    
    // Get account from Firestore by igUserId
    const igAccount = await getIGAccountByUserId(igAccountId);
    
    if (!igAccount) {
      return res.status(404).json({ 
        message: 'Instagram account not found in database',
        igAccountId 
      });
    }

    // Test Instagram API connection
    const instagramAPI = new InstagramLoginAPI(igAccount.token);
    
    try {
      // Test getting user info
      const userInfo = await instagramAPI.getUser();
      
      return res.status(200).json({
        success: true,
        message: 'Instagram connection working',
        account: {
          id: userInfo.id,
          username: userInfo.username,
          accountType: userInfo.account_type,
          isActive: igAccount.isActive
        },
        token: {
          exists: !!igAccount.token,
          length: igAccount.token?.length || 0,
          lastUsed: igAccount.updatedAt
        }
      });
      
    } catch (igError: any) {
      return res.status(400).json({
        success: false,
        message: 'Instagram API error',
        error: igError.message,
        errorCode: igError.code,
        account: {
          id: igAccountId,
          isActive: igAccount.isActive
        },
        token: {
          exists: !!igAccount.token,
          length: igAccount.token?.length || 0,
          lastUsed: igAccount.updatedAt
        }
      });
    }

  } catch (error: any) {
    console.error('Test connection error:', error);
    return res.status(500).json({ 
      message: 'Test failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}