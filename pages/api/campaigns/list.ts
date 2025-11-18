import type { NextApiRequest, NextApiResponse } from 'next';
import { getCampaignsByUser, getPostsByUser } from '../../../lib/firestore';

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
    const campaigns = await getCampaignsByUser(firebaseUid);
    const allPosts = await getPostsByUser(firebaseUid);
    
    // Count posts for each campaign
    const postCounts = new Map<string, number>();
    allPosts.forEach(post => {
      if (post.campaignId) {
        postCounts.set(post.campaignId, (postCounts.get(post.campaignId) || 0) + 1);
      }
    });
    
    // Convert to format expected by frontend
    const campaignData = campaigns.map(campaign => ({
      id: campaign.id,
      context: campaign.context,
      goals: campaign.goals,
      start_date: campaign.startDate,
      end_date: campaign.endDate,
      frequency: campaign.frequency,
      thumbnails: [],
      post_count: postCounts.get(campaign.id || '') || 0
    }));

    return res.status(200).json({ campaigns: campaignData });
  } catch (e: any) {
    console.error('campaign list error:', e);
    return res.status(500).json({ message: 'Server error' });
  }
}

