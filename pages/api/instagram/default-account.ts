import type { NextApiRequest, NextApiResponse } from 'next';
import { getIGAccountsByUser } from '../../../lib/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const { firebaseUid } = req.body || {};
  
  if (!firebaseUid) {
    return res.status(400).json({ message: 'Firebase UID required' });
  }

  try {
    // Get user's Instagram accounts
    const igAccounts = await getIGAccountsByUser(firebaseUid);
    
    // Determine the default account (first active account)
    let defaultAccount = null;
    
    if (igAccounts.length > 0) {
      const activeAccount = igAccounts.find(acc => acc.isActive) || igAccounts[0];
      if (activeAccount) {
        defaultAccount = {
          id: activeAccount.igUserId,
          username: activeAccount.username,
          igUserId: activeAccount.igUserId,
          accountType: activeAccount.accountType,
          isActive: activeAccount.isActive,
        };
      }
    }

    return res.status(200).json({
      defaultAccount,
      totalAccounts: igAccounts.length,
    });

  } catch (error: any) {
    console.error('Get default account error:', error);
    return res.status(500).json({ 
      message: 'Failed to get default Instagram account',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}