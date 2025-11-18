import type { NextApiRequest, NextApiResponse } from 'next';
import { deletePost, deleteScheduledPost } from '../../../lib/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'DELETE') {
    res.setHeader('Allow', ['DELETE']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }
  
  const { firebaseUid, postId, type } = req.body || {};
  if (!firebaseUid) return res.status(401).json({ message: 'Firebase UID required' });
  if (!postId) return res.status(400).json({ message: 'Post ID required' });
  if (!type || !['post', 'scheduled'].includes(type)) {
    return res.status(400).json({ message: 'Type must be "post" or "scheduled"' });
  }

  try {
    if (type === 'post') {
      await deletePost(postId);
    } else {
      await deleteScheduledPost(postId);
    }
    
    return res.status(200).json({ 
      success: true,
      message: `${type === 'post' ? 'Post' : 'Scheduled post'} deleted successfully`
    });
  } catch (e: any) {
    console.error('post delete error:', e);
    return res.status(500).json({ message: 'Server error', error: e.message });
  }
}