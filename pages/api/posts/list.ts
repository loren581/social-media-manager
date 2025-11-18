import type { NextApiRequest, NextApiResponse } from 'next';
import { getPostsByUser } from '../../../lib/firestore';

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
    const posts = await getPostsByUser(firebaseUid);
    
    // Convert to format expected by frontend
    const postData = posts.map(post => ({
      id: post.id,
      campaign_id: post.campaignId,
      date: post.date.toDate().toISOString(),
      caption: post.caption,
      image_url: post.imageUrl,
      status: post.status
    }));

    return res.status(200).json({ posts: postData });
  } catch (e: any) {
    console.error('posts list error:', e);
    return res.status(500).json({ message: 'Server error' });
  }
}

