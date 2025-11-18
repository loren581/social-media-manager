import type { NextApiRequest, NextApiResponse } from 'next';
import { getScheduledPostsByStatus, updateScheduledPost, getIGAccountsByUser } from '../../../lib/firestore';
import { InstagramLoginAPI } from '../../../lib/instagram-api';
import { Timestamp } from 'firebase/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  try {
    console.log('🔄 Processing pending video containers...');
    
    // Get all posts with status "processing"
    const processingPosts = await getScheduledPostsByStatus('processing');
    console.log(`📋 Found ${processingPosts.length} videos to process`);

    let publishedCount = 0;
    let failedCount = 0;
    const results = [];

    for (const post of processingPosts) {
      if (!post.id || !post.containerId) {
        console.warn(`⚠️ Post ${post.id || 'unknown'} has no ID or container ID, skipping`);
        continue;
      }

      try {
        // Get user's Instagram accounts to find the token
        const igAccounts = await getIGAccountsByUser(post.uid);
        const account = igAccounts.find(acc => acc.igUserId === post.igAccountId);
        
        if (!account || !account.token) {
          console.warn(`⚠️ No valid token for post ${post.id}, skipping`);
          continue;
        }
        
        const instagramAPI = new InstagramLoginAPI(account.token);
        
        // Check container status
        const status = await instagramAPI.getContainerStatus(post.containerId);
        console.log(`📹 Container ${post.containerId} status: ${status.status_code}`);

        if (status.status_code === 'FINISHED') {
          // Try to publish
          const publishResult = await instagramAPI.publishContainer(post.containerId);
          
          await updateScheduledPost(post.id, {
            status: 'done',
            publishedMediaId: publishResult.id,
            publishedAt: Timestamp.now()
          });

          publishedCount++;
          results.push({
            postId: post.id,
            containerId: post.containerId,
            status: 'published',
            publishedId: publishResult.id
          });
          
          console.log(`✅ Published post ${post.id}`);
          
        } else if (status.status_code === 'ERROR') {
          await updateScheduledPost(post.id, {
            status: 'failed',
            lastError: 'Instagram video processing failed'
          });
          
          failedCount++;
          results.push({
            postId: post.id,
            containerId: post.containerId,
            status: 'failed',
            error: 'Instagram video processing failed'
          });
          
          console.log(`❌ Failed post ${post.id}: Instagram processing error`);
          
        } else {
          // Still processing, check if it's been too long
          const processingTime = Date.now() - (post.processingStartedAt?.toDate?.()?.getTime() || 0);
          if (processingTime > 10 * 60 * 1000) { // 10 minutes
            await updateScheduledPost(post.id, {
              status: 'failed',
              lastError: 'Instagram video processing timeout'
            });
            
            failedCount++;
            results.push({
              postId: post.id,
              containerId: post.containerId,
              status: 'timeout',
              error: 'Processing timeout'
            });
            
            console.log(`⏰ Timeout post ${post.id}: Processing took too long`);
          } else {
            results.push({
              postId: post.id,
              containerId: post.containerId,
              status: 'still_processing',
              processingTime: Math.round(processingTime / 1000) + 's'
            });
            
            console.log(`⏳ Post ${post.id} still processing (${Math.round(processingTime / 1000)}s)`);
          }
        }

      } catch (error: any) {
        console.error(`❌ Error processing post ${post.id}:`, error);
        
        await updateScheduledPost(post.id, {
          status: 'failed',
          lastError: error.message
        });
        
        failedCount++;
        results.push({
          postId: post.id,
          containerId: post.containerId,
          status: 'error',
          error: error.message
        });
      }
    }

    return res.status(200).json({
      success: true,
      message: `Processed ${processingPosts.length} videos`,
      published: publishedCount,
      failed: failedCount,
      stillProcessing: processingPosts.length - publishedCount - failedCount,
      results
    });

  } catch (error: any) {
    console.error('Video processing job error:', error);
    return res.status(500).json({ 
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}