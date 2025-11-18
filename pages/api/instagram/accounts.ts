import type { NextApiRequest, NextApiResponse } from 'next';
import { getIGAccountsByUser, getScheduledPostsByUser, saveIGAccount, updateScheduledPost, getCampaignsByUser } from '../../../lib/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'POST') {
    return handleLoad(req, res);
  } else if (req.method === 'PUT') {
    return handleSave(req, res);
  } else {
    res.setHeader('Allow', ['POST', 'PUT']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }
}

async function handleLoad(req: NextApiRequest, res: NextApiResponse) {
  const { firebaseUid } = req.body || {};
  
  if (!firebaseUid) {
    return res.status(400).json({ message: 'Firebase UID required' });
  }

  try {
    // Get user's Instagram accounts
    const igAccounts = await getIGAccountsByUser(firebaseUid);
    
    // Get user's scheduled posts
    const scheduledPosts = await getScheduledPostsByUser(firebaseUid);
    console.log(`Found ${scheduledPosts.length} scheduled posts for user ${firebaseUid}`);
    
    // Get user's campaigns for campaign name lookup
    const campaigns = await getCampaignsByUser(firebaseUid);
    const campaignMap = new Map(campaigns.map(c => [c.id, c.context]));

    // Format accounts to match InstagramPage interface
    const accounts = igAccounts.map(account => ({
      id: account.igUserId, // Use igUserId as the ID for form selection
      username: account.username,
      igUserId: account.igUserId,
      accountType: account.accountType,
      mediaCount: account.mediaCount,
      token: account.token,
      isActive: account.isActive,
    }));

    // Format scheduled posts to match both InstagramPage and CalendarPage interfaces
    const posts = scheduledPosts.map(post => ({
      id: post.id,
      igAccountId: post.igAccountId,
      kind: post.kind,
      caption: post.caption,
      media: post.media, // Include media array for Calendar page
      mediaCount: post.media.length,
      scheduledAt: post.scheduledAtUTC.toDate().toISOString(),
      status: post.status,
      attempts: post.attempts,
      lastError: post.lastError,
      publishedMediaId: post.publishedMediaId,
      campaignId: post.campaignId, // Include campaign info
      campaignName: post.campaignId ? campaignMap.get(post.campaignId) || 'Unknown Campaign' : null, // Include campaign name
      source: post.source, // Include source info
    }));

    return res.status(200).json({
      accounts,
      scheduledPosts: posts,
    });

  } catch (error: any) {
    console.error('Get accounts error:', error);
    return res.status(500).json({ 
      message: 'Failed to load Instagram data',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}

async function handleSave(req: NextApiRequest, res: NextApiResponse) {
  const { firebaseUid, account } = req.body || {};
  
  if (!firebaseUid || !account) {
    return res.status(400).json({ message: 'Firebase UID and account data required' });
  }

  try {
    // Save Instagram account to Firestore
    const accountData = {
      uid: firebaseUid,
      igUserId: account.igUserId,
      username: account.username,
      accountType: account.accountType,
      mediaCount: account.mediaCount,
      token: account.token,
      isActive: account.isActive
    };
    
    const accountId = await saveIGAccount(accountData);

    // Update any existing campaign posts that have placeholder account IDs
    try {
      const allScheduledPosts = await getScheduledPostsByUser(firebaseUid);
      const campaignPosts = allScheduledPosts.filter(post => 
        post.source === 'campaign' && 
        (post.igAccountId === 'campaign' || !post.igAccountId)
      );
      
      console.log(`Updating ${campaignPosts.length} campaign posts with new Instagram account`);
      
      for (const post of campaignPosts) {
        if (post.id) {
          await updateScheduledPost(post.id, {
            igAccountId: account.igUserId
          });
        }
      }
    } catch (error) {
      console.error('Error updating campaign posts:', error);
      // Don't fail the account save if post update fails
    }

    return res.status(200).json({
      success: true,
      accountId,
      message: 'Instagram account saved successfully'
    });

  } catch (error: any) {
    console.error('Save account error:', error);
    return res.status(500).json({ 
      message: 'Failed to save Instagram account',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      details: error.stack
    });
  }
}