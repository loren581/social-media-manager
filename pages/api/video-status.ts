import type { NextApiRequest, NextApiResponse } from 'next';
import { randomUUID } from 'crypto';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).send('Method not allowed');
  }

  const { videoId, firebaseUid } = req.query;

  if (!videoId || !firebaseUid) {
    return res.status(400).json({ error: 'videoId and firebaseUid are required' });
  }

  const apiKey = process.env.HEYGEN_API_KEY;
  
  if (!apiKey) {
    return res.status(500).json({ error: 'Server missing HEYGEN_API_KEY' });
  }

  try {
    console.log('📊 Checking video status for:', videoId);

    // Check status with HeyGen
    const statusResponse = await fetch(`https://api.heygen.com/v1/video_status.get?video_id=${videoId}`, {
      headers: {
        'X-Api-Key': apiKey
      }
    });

    if (!statusResponse.ok) {
      throw new Error(`Status check failed: ${statusResponse.statusText}`);
    }

    const statusData = await statusResponse.json();
    const status = statusData.data?.status;
    const videoUrl = statusData.data?.video_url;

    console.log('📊 Video status:', status);

    if (status === 'completed' && videoUrl) {
      console.log('✅ Video completed! Using HeyGen URL directly');
      
      const videoKey = `heygen-video-${Date.now()}-${randomUUID()}`;
      
      return res.status(200).json({
        status: 'completed',
        videoURL: {
          uri: videoUrl // Use HeyGen URL directly
        },
        videoKey,
        source: 'heygen',
        message: 'Video ready for use!'
      });

    } else if (status === 'failed') {
      return res.status(200).json({
        status: 'failed',
        error: statusData.data?.error || 'Video generation failed'
      });

    } else {
      // Still processing
      return res.status(200).json({
        status: status || 'processing',
        message: 'Video is still being generated...'
      });
    }

  } catch (error: any) {
    console.error('Error checking video status:', error);
    return res.status(500).json({
      status: 'error',
      error: 'Failed to check video status',
      details: error?.message || error
    });
  }
}