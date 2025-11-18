import type { NextApiRequest, NextApiResponse } from 'next';
import { getPostsByUser } from '../../../../lib/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const { firebaseUid } = req.body || {};
  if (!firebaseUid) return res.status(401).json({ message: 'Firebase UID required' });
  
  const { id } = req.query;
  const campaignId = String(id);
  if (!campaignId) return res.status(400).json({ message: 'Invalid campaign id' });

  try {
    // Get all posts for the user
    const allPosts = await getPostsByUser(firebaseUid);
    console.log(`Total posts for user ${firebaseUid}:`, allPosts.length);
    console.log('All posts:', allPosts.map(p => ({ id: p.id, campaignId: p.campaignId, caption: p.caption?.substring(0, 50) })));
    
    // Filter posts for this specific campaign
    const campaignPosts = allPosts
      .filter(post => post.campaignId === campaignId)
      .map(post => ({
        id: post.id,
        date: post.date.toDate().toISOString(),
        caption: post.caption || '',
        image_url: post.imageUrl || '',
        status: post.status
      }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    console.log(`Filtered posts for campaign ${campaignId}:`, campaignPosts.length);
    return res.status(200).json({ posts: campaignPosts });
  } catch (e: any) {
    console.error('campaign posts error:', e);
    return res.status(500).json({ message: 'Server error', error: e.message });
  }
}

