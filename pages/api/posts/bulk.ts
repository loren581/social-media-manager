import type { NextApiRequest, NextApiResponse } from 'next';
import { savePost, createScheduledPost, getIGAccountsByUser } from '../../../lib/firestore';
import { Timestamp } from 'firebase/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }
  
  const { firebaseUid, posts } = req.body || {};
  if (!firebaseUid) return res.status(401).json({ message: 'Firebase UID required' });
  if (!Array.isArray(posts) || posts.length === 0) return res.status(400).json({ message: 'No posts provided' });

  try {
    // Get user's Instagram accounts to determine the default account
    const igAccounts = await getIGAccountsByUser(firebaseUid);
    
    // Always use the first active Instagram account as default, or create placeholder posts
    let defaultIgAccountId = 'campaign'; // fallback placeholder
    let hasRealAccount = false;
    
    if (igAccounts.length > 0) {
      // Use the first active account as default
      const activeAccount = igAccounts.find(acc => acc.isActive) || igAccounts[0];
      if (activeAccount && activeAccount.igUserId) {
        defaultIgAccountId = activeAccount.igUserId;
        hasRealAccount = true;
      }
    }
    
    console.log(`Using default Instagram account: ${defaultIgAccountId} (real account: ${hasRealAccount})`);
    
    // Save each post to both collections for unified data access
    const savedPosts = [];
    for (const post of posts) {
      // Save to posts collection (for campaign tracking)
      const postId = await savePost({
        firebaseUid,
        campaignId: post.campaign_id ? String(post.campaign_id) : undefined,
        date: Timestamp.fromDate(new Date(post.date)),
        caption: post.caption || '',
        imageUrl: post.image_url,
        status: post.status || 'Scheduled'
      });
      
      // Always save to scheduled_posts collection (for Calendar and Instagram views)
      // This ensures campaign posts appear in the queue regardless of account status
      if (post.image_url) {
        const scheduledPostId = await createScheduledPost({
          uid: firebaseUid,
          igAccountId: defaultIgAccountId, // Always use the determined default account
          kind: 'image',
          caption: post.caption || '',
          media: [post.image_url],
          scheduledAtUTC: Timestamp.fromDate(new Date(post.date)),
          status: hasRealAccount ? 'queued' : 'queued', // Always queued - ready for Instagram posting
          attempts: 0,
          campaignId: post.campaign_id ? String(post.campaign_id) : undefined,
          source: 'campaign'
        });
        console.log(`Created scheduled post ${scheduledPostId} for campaign post ${postId} with account ${defaultIgAccountId} (status: queued)`);
      }
      
      savedPosts.push(postId);
    }
    
    return res.status(200).json({ 
      success: true, 
      savedPosts: savedPosts.length,
      postIds: savedPosts 
    });
  } catch (e: any) {
    console.error('posts bulk error:', e);
    return res.status(500).json({ message: 'Server error', error: e.message });
  }
}

