import type { NextApiRequest, NextApiResponse } from 'next';
import { InstagramLoginAPI } from '../../../lib/instagram-api';

interface SimpleScheduleRequest {
  imageUrl: string;
  caption: string;
  publishNow?: boolean; // For testing - publish immediately
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  
  if (!token) {
    return res.status(400).json({ message: 'Instagram token not configured' });
  }

  try {
    const { imageUrl, caption, publishNow = false }: SimpleScheduleRequest = req.body;

    // Validation
    if (!imageUrl) {
      return res.status(400).json({ message: 'imageUrl is required' });
    }

    // Validate URL
    try {
      new URL(imageUrl);
    } catch {
      return res.status(400).json({ message: 'Invalid imageUrl format' });
    }

    const instagramAPI = new InstagramLoginAPI(token);

    // Step 1: Create media container
    // Instagram requires direct JPEG URLs, not redirecting services
    const container = await instagramAPI.createContainer({
      image_url: imageUrl,
      caption: caption || '',
    });

    if (publishNow) {
      // Step 2: Publish immediately (for testing)
      const publishResult = await instagramAPI.publishContainer(container.id);

      return res.status(200).json({
        success: true,
        message: 'Post published successfully!',
        containerId: container.id,
        publishedId: publishResult.id,
        instagramUrl: `https://www.instagram.com/p/${publishResult.id}/`
      });
    } else {
      // Just create container (for scheduled publishing later)
      return res.status(200).json({
        success: true,
        message: 'Post container created (ready for scheduling)',
        containerId: container.id,
        note: 'Use publishNow:true to publish immediately for testing'
      });
    }

  } catch (error: any) {
    console.error('Schedule error:', error);
    return res.status(500).json({
      message: 'Schedule failed',
      error: error.message,
      troubleshooting: [
        'Check if image URL is accessible',
        'Verify Instagram API permissions',
        'Ensure image meets Instagram requirements (JPG/PNG, max 8MB)'
      ]
    });
  }
}