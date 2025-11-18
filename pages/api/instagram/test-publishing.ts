import type { NextApiRequest, NextApiResponse } from 'next';
import { InstagramLoginAPI } from '../../../lib/instagram-api';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  
  if (!token) {
    return res.status(400).json({ message: 'Instagram token not configured' });
  }

  try {
    const instagramAPI = new InstagramLoginAPI(token);

    // Test 1: Get user info and publishing capabilities
    const publishTest = await instagramAPI.testPublishCapabilities();

    // Test 2: Get recent media (to show existing posts)
    let recentMedia: any[] = [];
    try {
      recentMedia = await instagramAPI.getUserMedia(5);
    } catch (error: any) {
      console.log('Media fetch error (non-critical):', error.message);
    }

    return res.status(200).json({
      message: 'Instagram Login API Publishing Test',
      account: {
        username: 'monoappruni', // From previous test
        id: '24337999949205550'
      },
      publishing: publishTest,
      recentMedia: recentMedia.map(media => ({
        id: media.id,
        type: media.media_type,
        caption: media.caption?.substring(0, 100) + (media.caption?.length > 100 ? '...' : ''),
        timestamp: media.timestamp
      })),
      readyForScheduling: publishTest.canPublish && !publishTest.error,
      nextSteps: publishTest.canPublish ? [
        '✅ Account supports publishing',
        '✅ Instagram Login API working',
        '🚀 Ready to schedule posts!',
        '📝 Visit /dashboard/instagram to schedule your first post'
      ] : [
        '❌ Account cannot publish',
        '🔧 Check account type (needs BUSINESS or CREATOR)',
        '📋 Verify Instagram API permissions'
      ]
    });

  } catch (error: any) {
    return res.status(500).json({
      message: 'Publishing test failed',
      error: error.message,
      troubleshooting: [
        'Check if token has publishing permissions',
        'Verify account is Business or Creator type',
        'Ensure Instagram Login API is properly configured'
      ]
    });
  }
}