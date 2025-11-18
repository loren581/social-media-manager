import type { NextApiRequest, NextApiResponse } from 'next';
import { deleteCampaign, deletePostsByCampaign, deleteScheduledPostsByCampaign } from '../../../lib/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'DELETE') {
    res.setHeader('Allow', ['DELETE']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }
  
  const { firebaseUid, campaignId } = req.body || {};
  if (!firebaseUid) return res.status(401).json({ message: 'Firebase UID required' });
  if (!campaignId) return res.status(400).json({ message: 'Campaign ID required' });

  try {
    // Delete all posts associated with this campaign first
    const deletedPosts = await deletePostsByCampaign(campaignId);
    const deletedScheduledPosts = await deleteScheduledPostsByCampaign(campaignId);
    
    // Then delete the campaign itself
    await deleteCampaign(campaignId);
    
    return res.status(200).json({ 
      success: true,
      message: 'Campaign and all associated posts deleted successfully',
      deletedPosts,
      deletedScheduledPosts
    });
  } catch (e: any) {
    console.error('campaign delete error:', e);
    return res.status(500).json({ message: 'Server error', error: e.message });
  }
}