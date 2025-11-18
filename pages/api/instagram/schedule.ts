import type { NextApiRequest, NextApiResponse } from 'next';
import { InstagramLoginAPI } from '../../../lib/instagram-api';
import { createScheduledPost, updateScheduledPost } from '../../../lib/firestore';
import { Timestamp } from 'firebase/firestore';

interface ScheduleRequest {
  firebaseUid: string;
  igAccountId: string; // This will be the Instagram user ID from the connected account
  kind: 'image' | 'video' | 'reel' | 'carousel';
  caption: string;
  media: string[]; // URLs to media files
  scheduledAtUTC: string; // ISO string
  token: string; // The user's Instagram access token
  campaignId?: string; // Optional campaign reference
  source?: 'manual' | 'campaign' | 'calendar'; // Track source
  postNow?: boolean; // Flag to bypass time validation for immediate posting
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  try {
    const {
      firebaseUid,
      igAccountId,
      kind,
      caption,
      media,
      scheduledAtUTC,
      token,
      campaignId,
      source = 'manual',
      postNow = false
    }: ScheduleRequest = req.body;

    // Validation
    if (!firebaseUid || !igAccountId || !kind || !media?.length || !scheduledAtUTC || !token) {
      return res.status(400).json({ 
        message: 'Missing required fields: firebaseUid, igAccountId, kind, media, scheduledAtUTC, token' 
      });
    }

    // Validate media URLs
    const invalidMedia = media.filter(url => {
      try {
        new URL(url);
        return false;
      } catch {
        return true;
      }
    });

    if (invalidMedia.length > 0) {
      return res.status(400).json({ 
        message: 'Invalid media URLs detected',
        invalidMedia 
      });
    }

    // Validate scheduled time
    const scheduledDate = new Date(scheduledAtUTC);
    if (isNaN(scheduledDate.getTime())) {
      return res.status(400).json({ message: 'Invalid scheduledAtUTC format' });
    }

    // Validate that scheduled time is at :00 or :30 minutes (unless posting immediately)
    if (!postNow) {
      const minutes = scheduledDate.getMinutes();
      if (minutes !== 0 && minutes !== 30) {
        return res.status(400).json({ 
          message: 'Posts can only be scheduled for :00 or :30 minutes (e.g., 2:00 PM, 2:30 PM)',
          providedMinutes: minutes 
        });
      }
    }

    // Validate media type constraints
    if (kind === 'carousel' && media.length < 2) {
      return res.status(400).json({ message: 'Carousel posts require at least 2 media items' });
    }

    if (kind === 'carousel' && media.length > 10) {
      return res.status(400).json({ message: 'Carousel posts support maximum 10 media items' });
    }

    if (['image', 'video', 'reel'].includes(kind) && media.length !== 1) {
      return res.status(400).json({ message: `${kind} posts require exactly 1 media item` });
    }

    // Test the Instagram API connection
    const instagramAPI = new InstagramLoginAPI(token);
    
    // Verify the account and token
    try {
      const userInfo = await instagramAPI.getUser();
      
      if (userInfo.id !== igAccountId) {
        return res.status(400).json({ 
          message: 'Token does not match the specified Instagram account',
          provided: igAccountId,
          actual: userInfo.id
        });
      }

      if (userInfo.account_type !== 'BUSINESS' && userInfo.account_type !== 'CREATOR') {
        return res.status(400).json({ 
          message: 'Account must be a Business or Creator account to schedule posts',
          accountType: userInfo.account_type
        });
      }
    } catch (error: any) {
      // If token is invalid, try to refresh it automatically
      console.log('Token validation failed, attempting refresh...');
      
      try {
        const refreshResponse = await fetch(`${req.headers.origin || 'http://localhost:3000'}/api/instagram/refresh-token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            firebaseUid,
            igAccountId
          })
        });

        if (refreshResponse.ok) {
          const refreshData = await refreshResponse.json();
          console.log('Token refreshed successfully, retrying...');
          
          // Return a special response indicating token was refreshed and request should be retried
          return res.status(202).json({
            message: 'Token was refreshed, please retry your request',
            tokenRefreshed: true
          });
        } else {
          const refreshError = await refreshResponse.json();
          console.error('Token refresh failed:', refreshError);
          
          return res.status(401).json({
            message: 'Invalid or expired Instagram token - please reconnect your Instagram account',
            error: error.message,
            requiresReauth: refreshError.requiresReauth || true
          });
        }
      } catch (refreshError) {
        console.error('Failed to attempt token refresh:', refreshError);
        
        return res.status(401).json({
          message: 'Invalid or expired Instagram token - please reconnect your Instagram account',
          error: error.message,
          requiresReauth: true
        });
      }
    }

    // Determine if this is immediate or future scheduling
    const isImmediate = new Date(scheduledAtUTC) <= new Date();
    
    if (isImmediate) {
      // For immediate scheduling, create post record and publish
      try {
        // First, save to database as "running"
        const postData: any = {
          uid: firebaseUid,
          igAccountId: igAccountId,
          kind: kind,
          caption: caption,
          media: media,
          scheduledAtUTC: Timestamp.fromDate(new Date(scheduledAtUTC)),
          status: 'running',
          attempts: 1,
          source
        };
        
        // Only include campaignId if it's defined
        if (campaignId) {
          postData.campaignId = campaignId;
        }
        
        const postId = await createScheduledPost(postData);

        try {
          // Create and publish immediately
          const mediaUrl = media[0]; // For now, handle single media
          
          // Use correct parameter based on content type
          const containerPayload: any = {
            caption: caption || '',
          };
          
          if (kind === 'video' || kind === 'reel') {
            containerPayload.video_url = mediaUrl;
            // Instagram deprecated VIDEO type - all videos must be REELS now
            containerPayload.media_type = 'REELS';
            console.log('📹 Creating REELS container with payload:', JSON.stringify(containerPayload, null, 2));
            console.log('📹 Video URL being used:', mediaUrl);
            console.log('📹 Video URL length:', mediaUrl.length);
            console.log('📹 Video URL valid?:', !!mediaUrl && mediaUrl.startsWith('http'));
          } else {
            containerPayload.image_url = mediaUrl;
            containerPayload.media_type = 'IMAGE';
            console.log('📷 Creating image container with payload:', JSON.stringify(containerPayload, null, 2));
          }
          
          const container = await instagramAPI.createContainer(containerPayload);
          console.log('📹 Container created, ID:', container.id);

          if (kind === 'video' || kind === 'reel') {
            // For videos, create container but don't publish immediately
            // Update post as "processing" and let the background job handle publishing
            await updateScheduledPost(postId, {
              status: 'processing',
              containerId: container.id,
              processingStartedAt: Timestamp.now()
            });

            console.log('📹 Video container created, will be published by background job');
            
            return res.status(200).json({
              success: true,
              message: 'Video container created! Publishing will complete in background.',
              containerId: container.id,
              scheduledFor: 'processing',
              account: `@${igAccountId}`,
              postId: postId,
              note: 'Video is being processed by Instagram and will be published automatically'
            });
          } else {
            // For images, publish immediately as before
            const publishResult = await instagramAPI.publishContainer(container.id);

            // Update post as completed
            await updateScheduledPost(postId, {
              status: 'done',
              publishedMediaId: publishResult.id,
              containerId: container.id
            });

            return res.status(200).json({
              success: true,
              message: 'Post published immediately!',
              containerId: container.id,
              publishedId: publishResult.id,
              scheduledFor: 'immediate',
              account: `@${igAccountId}`,
              postId: postId
            });
          }

        } catch (publishError: any) {
          // Update post as failed
          await updateScheduledPost(postId, {
            status: 'failed',
            lastError: publishError.message
          });

          return res.status(500).json({
            message: 'Failed to publish post',
            error: publishError.message,
            postId: postId
          });
        }

      } catch (dbError: any) {
        return res.status(500).json({
          message: 'Failed to create post record',
          error: dbError.message
        });
      }
    } else {
      // For future scheduling, save to database as "queued"
      try {
        const postData: any = {
          uid: firebaseUid,
          igAccountId: igAccountId,
          kind: kind,
          caption: caption,
          media: media,
          scheduledAtUTC: Timestamp.fromDate(new Date(scheduledAtUTC)),
          status: 'queued',
          attempts: 0,
          source
        };
        
        // Only include campaignId if it's defined
        if (campaignId) {
          postData.campaignId = campaignId;
        }
        
        const postId = await createScheduledPost(postData);

        return res.status(200).json({
          success: true,
          message: 'Post scheduled successfully!',
          scheduledFor: scheduledAtUTC,
          account: `@${igAccountId}`,
          postId: postId,
          note: 'Post will be published at the scheduled time'
        });

      } catch (dbError: any) {
        return res.status(500).json({
          message: 'Failed to schedule post',
          error: dbError.message
        });
      }
    }

  } catch (error: any) {
    console.error('Schedule post error:', error);
    return res.status(500).json({ 
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}