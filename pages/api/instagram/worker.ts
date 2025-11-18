import type { NextApiRequest, NextApiResponse } from 'next';
import { 
  getQueuedPosts, 
  updateScheduledPost, 
  getIGAccountByUserId,
  updateIGAccount,
  type ScheduledPost 
} from '../../../lib/firestore';
import { InstagramLoginAPI } from '../../../lib/instagram-api';
import { Timestamp } from 'firebase/firestore';

// Rate limiting: Max 25 posts per IG account per 24 hours
const RATE_LIMIT_PER_ACCOUNT = 25;
const RATE_LIMIT_WINDOW_HOURS = 24;

// Retry configuration
const MAX_ATTEMPTS = 3;
const RETRY_DELAYS = [60000, 300000, 900000]; // 1min, 5min, 15min

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  // Verify worker authorization
  const authHeader = req.headers.authorization;
  const workerSecret = process.env.WORKER_SECRET;
  
  if (!workerSecret || authHeader !== `Bearer ${workerSecret}`) {
    return res.status(401).json({ message: 'Unauthorized worker request' });
  }

  const metaAppId = process.env.META_APP_ID;
  const metaAppSecret = process.env.META_APP_SECRET;

  if (!metaAppId || !metaAppSecret) {
    return res.status(500).json({ message: 'Meta configuration missing' });
  }

  try {
    // Note: MetaAPI not used in current implementation, using InstagramLoginAPI with user tokens instead
    
    // Get queued posts (limit to safe batch size)
    const queuedPosts = await getQueuedPosts(10);
    
    if (queuedPosts.length === 0) {
      return res.status(200).json({ 
        message: 'No posts to process',
        processed: 0 
      });
    }

    const results = [];
    
    for (const post of queuedPosts) {
      try {
        // Lock the job
        await updateScheduledPost(post.id!, {
          status: 'running',
          lockedAt: Timestamp.now(),
        });

        const result = await processPost(post);
        results.push(result);
        
      } catch (error: any) {
        console.error(`Error processing post ${post.id}:`, error);
        
        // Handle retry logic
        const newAttempts = post.attempts + 1;
        
        if (newAttempts >= MAX_ATTEMPTS) {
          // Max attempts reached, mark as failed
          await updateScheduledPost(post.id!, {
            status: 'failed',
            attempts: newAttempts,
            lastError: error.message,
          });
          
          results.push({
            postId: post.id,
            status: 'failed',
            error: error.message,
          });
        } else {
          // Schedule retry with exponential backoff
          const retryDelay = RETRY_DELAYS[newAttempts - 1] || RETRY_DELAYS[RETRY_DELAYS.length - 1];
          const retryTime = new Date(Date.now() + retryDelay);
          
          await updateScheduledPost(post.id!, {
            status: 'queued',
            attempts: newAttempts,
            lastError: error.message,
            scheduledAtUTC: Timestamp.fromDate(retryTime),
          });
          
          results.push({
            postId: post.id,
            status: 'retrying',
            retryAt: retryTime.toISOString(),
            attempt: newAttempts,
          });
        }
      }
    }

    return res.status(200).json({
      message: 'Worker completed',
      processed: results.length,
      results,
    });

  } catch (error: any) {
    console.error('Worker error:', error);
    return res.status(500).json({ 
      message: 'Worker failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}

async function processPost(post: ScheduledPost) {
  // Get Instagram account by igUserId
  const igAccount = await getIGAccountByUserId(post.igAccountId);
  if (!igAccount) {
    throw new Error('Instagram account not found');
  }

  if (!igAccount.isActive) {
    throw new Error('Instagram account is inactive');
  }

  // Use the Instagram Login API token (doesn't expire like FB tokens)
  const accessToken = igAccount.token;
  const instagramAPI = new InstagramLoginAPI(accessToken);

  // Check rate limits (simplified - you might want to implement more sophisticated tracking)
  // For now, we'll just proceed and let Instagram's rate limiting handle it

  // Create media container(s)
  let containerId: string;
  
  if (post.kind === 'carousel') {
    // For carousel posts, create individual containers first
    const childContainers = [];
    
    for (const mediaUrl of post.media) {
      const isVideo = mediaUrl.toLowerCase().includes('.mp4') || mediaUrl.toLowerCase().includes('.mov');
      
      const childContainer = await instagramAPI.createContainer({
        [isVideo ? 'video_url' : 'image_url']: mediaUrl,
        // media_type is auto-detected for images/videos, only specify for reels
      });
      
      childContainers.push(childContainer.id);
      
      // If video, wait for processing
      if (isVideo) {
        await waitForVideoProcessing(childContainer.id, accessToken);
      }
    }
    
    // Create carousel container
    const carouselContainer = await instagramAPI.createContainer({
      children: childContainers,
      caption: post.caption,
    });
    
    containerId = carouselContainer.id;
    
  } else {
    // Single media post
    const mediaUrl = post.media[0];
    const isVideo = mediaUrl.toLowerCase().includes('.mp4') || mediaUrl.toLowerCase().includes('.mov');
    
    const container = await instagramAPI.createContainer({
      [isVideo ? 'video_url' : 'image_url']: mediaUrl,
      caption: post.caption,
      media_type: post.kind === 'reel' ? 'REELS' : undefined, // Only specify for reels
    });
    
    containerId = container.id;
    
    // If video, wait for processing
    if (isVideo) {
      await waitForVideoProcessing(containerId, accessToken);
    }
  }

  // Update post with container ID
  await updateScheduledPost(post.id!, {
    containerId,
  });

  // Publish the container
  const publishResult = await instagramAPI.publishContainer(containerId);

  // Mark as completed
  await updateScheduledPost(post.id!, {
    status: 'done',
    publishedMediaId: publishResult.id,
  });

  return {
    postId: post.id,
    status: 'published',
    publishedMediaId: publishResult.id,
  };
}

async function waitForVideoProcessing(
  containerId: string, 
  accessToken: string,
  maxWaitTime = 300000 // 5 minutes
): Promise<void> {
  const startTime = Date.now();
  const pollInterval = 5000; // 5 seconds
  
  while (Date.now() - startTime < maxWaitTime) {
    // Check container status using Instagram Graph API directly
    const response = await fetch(
      `https://graph.instagram.com/${containerId}?fields=status_code&access_token=${accessToken}`
    );
    const status = await response.json();
    
    if (status.status_code === 'FINISHED') {
      return;
    }
    
    if (status.status_code === 'ERROR') {
      throw new Error('Video processing failed');
    }
    
    // Wait before next poll
    await new Promise(resolve => setTimeout(resolve, pollInterval));
  }
  
  throw new Error('Video processing timeout');
}