import type { NextApiRequest, NextApiResponse } from 'next';
import { 
  getQueuedPosts, 
  getRunningPosts,
  getRecentPosts 
} from '../../../lib/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  // Verify worker authorization
  const authHeader = req.headers.authorization;
  const workerSecret = process.env.WORKER_SECRET;
  
  if (!workerSecret || authHeader !== `Bearer ${workerSecret}`) {
    return res.status(401).json({ message: 'Unauthorized status request' });
  }

  try {
    // Get current queue status
    const queuedPosts = await getQueuedPosts(50); // Get more for status check
    const runningPosts = await getRunningPosts(10);
    const recentPosts = await getRecentPosts(20, 24); // Last 24 hours
    
    const now = new Date();
    
    // Count overdue posts (should have been processed already)
    const overduePosts = queuedPosts.filter(post => {
      const scheduledTime = post.scheduledAtUTC.toDate();
      const minutesOverdue = (now.getTime() - scheduledTime.getTime()) / (1000 * 60);
      return minutesOverdue > 10; // Consider overdue if more than 10 minutes late
    });
    
    // Count posts by status in recent period
    const recentStats = {
      completed: recentPosts.filter(p => p.status === 'done').length,
      failed: recentPosts.filter(p => p.status === 'failed').length,
      retried: recentPosts.filter(p => p.attempts > 1).length,
    };
    
    // Calculate next scheduled post
    const nextPost = queuedPosts
      .sort((a, b) => a.scheduledAtUTC.toDate().getTime() - b.scheduledAtUTC.toDate().getTime())[0];
    
    return res.status(200).json({
      timestamp: now.toISOString(),
      queue: {
        total: queuedPosts.length,
        overdue: overduePosts.length,
        running: runningPosts.length,
        next: nextPost ? {
          id: nextPost.id,
          scheduledAt: nextPost.scheduledAtUTC.toDate().toISOString(),
          minutesUntil: Math.round((nextPost.scheduledAtUTC.toDate().getTime() - now.getTime()) / (1000 * 60))
        } : null
      },
      recent24h: {
        total: recentPosts.length,
        ...recentStats,
        successRate: recentPosts.length > 0 ? 
          Math.round((recentStats.completed / recentPosts.length) * 100) : 100
      },
      overduePosts: overduePosts.map(post => ({
        id: post.id,
        scheduledAt: post.scheduledAtUTC.toDate().toISOString(),
        minutesOverdue: Math.round((now.getTime() - post.scheduledAtUTC.toDate().getTime()) / (1000 * 60)),
        attempts: post.attempts
      })),
      needsAction: overduePosts.length > 0 || runningPosts.length > 5 // Too many running
    });

  } catch (error: any) {
    console.error('Status check error:', error);
    return res.status(500).json({ 
      message: 'Status check failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}