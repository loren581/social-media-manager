import type { NextApiRequest, NextApiResponse } from 'next';
import { getIGAccountsByUser, saveIGAccount } from '../../../lib/firestore';
import { MetaAPI } from '../../../lib/meta';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const { firebaseUid, igAccountId } = req.body;

  if (!firebaseUid || !igAccountId) {
    return res.status(400).json({ message: 'Firebase UID and Instagram Account ID required' });
  }

  try {
    // Get user's Instagram accounts
    const igAccounts = await getIGAccountsByUser(firebaseUid);
    const account = igAccounts.find(acc => acc.igUserId === igAccountId);

    if (!account) {
      return res.status(404).json({ message: 'Instagram account not found' });
    }

    // Initialize Meta API
    const metaAPI = new MetaAPI(
      process.env.FACEBOOK_APP_ID!,
      process.env.FACEBOOK_APP_SECRET!
    );

    try {
      // Refresh the long-lived token
      const refreshedTokenData = await metaAPI.refreshLongLived(account.token);
      
      // Update the account with the new token
      const updatedAccountData = {
        uid: firebaseUid,
        igUserId: account.igUserId,
        username: account.username,
        accountType: account.accountType,
        mediaCount: account.mediaCount,
        token: refreshedTokenData.access_token,
        isActive: account.isActive,
        tokenExpiresAt: new Date(Date.now() + (refreshedTokenData.expires_in * 1000)) // Store expiration time
      };

      await saveIGAccount(updatedAccountData);

      return res.status(200).json({
        success: true,
        message: 'Token refreshed successfully',
        expiresIn: refreshedTokenData.expires_in
      });

    } catch (refreshError: any) {
      console.error('Token refresh failed:', refreshError);
      
      // If refresh fails, the user needs to re-authenticate
      return res.status(401).json({
        success: false,
        message: 'Token refresh failed - user needs to re-authenticate',
        error: refreshError.message,
        requiresReauth: true
      });
    }

  } catch (error: any) {
    console.error('Refresh token error:', error);
    return res.status(500).json({ 
      message: 'Server error during token refresh',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}