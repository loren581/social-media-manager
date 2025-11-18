import type { NextApiRequest, NextApiResponse } from 'next';
import { getDocs, collection, query } from 'firebase/firestore';
import { db } from '../../../lib/firebase';

const SCHEDULED_POSTS_COLLECTION = 'scheduled_posts';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  // Verify worker authorization
  const authHeader = req.headers.authorization;
  const workerSecret = process.env.WORKER_SECRET;
  
  if (!workerSecret || authHeader !== `Bearer ${workerSecret}`) {
    return res.status(401).json({ message: 'Unauthorized debug request' });
  }

  try {
    // Get ALL posts to see what's in the database
    const q = query(collection(db, SCHEDULED_POSTS_COLLECTION));
    const querySnapshot = await getDocs(q);
    
    const now = new Date();
    
    const allPosts = querySnapshot.docs.map(doc => {
      const data = doc.data();
      const scheduledAt = data.scheduledAtUTC?.toDate();
      const createdAt = data.createdAt?.toDate();
      const updatedAt = data.updatedAt?.toDate();
      
      return {
        id: doc.id,
        status: data.status,
        scheduledAtUTC: scheduledAt?.toISOString(),
        createdAt: createdAt?.toISOString(),
        updatedAt: updatedAt?.toISOString(),
        isOverdue: scheduledAt ? scheduledAt <= now : false,
        minutesUntilScheduled: scheduledAt ? Math.round((scheduledAt.getTime() - now.getTime()) / (1000 * 60)) : null,
        caption: data.caption?.substring(0, 50) + '...',
        igAccountId: data.igAccountId,
        uid: data.uid,
        attempts: data.attempts || 0
      };
    });

    // Group by status
    const byStatus = allPosts.reduce((acc, post) => {
      const status = post.status || 'unknown';
      if (!acc[status]) acc[status] = [];
      acc[status].push(post);
      return acc;
    }, {} as Record<string, any[]>);

    // Find queued posts that should be processed
    const queuedPosts = allPosts.filter(post => post.status === 'queued');
    const overduePosts = queuedPosts.filter(post => post.isOverdue);
    const futurePosts = queuedPosts.filter(post => !post.isOverdue);

    return res.status(200).json({
      timestamp: now.toISOString(),
      summary: {
        total: allPosts.length,
        byStatus: Object.keys(byStatus).reduce((acc, status) => {
          acc[status] = byStatus[status].length;
          return acc;
        }, {} as Record<string, number>)
      },
      queued: {
        total: queuedPosts.length,
        overdue: overduePosts.length,
        future: futurePosts.length
      },
      allPosts: allPosts.sort((a, b) => {
        const aTime = a.scheduledAtUTC ? new Date(a.scheduledAtUTC).getTime() : 0;
        const bTime = b.scheduledAtUTC ? new Date(b.scheduledAtUTC).getTime() : 0;
        return aTime - bTime;
      }),
      overduePosts,
      futurePosts: futurePosts.slice(0, 5) // Show next 5 upcoming
    });

  } catch (error: any) {
    console.error('Debug posts error:', error);
    return res.status(500).json({ 
      message: 'Debug failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}