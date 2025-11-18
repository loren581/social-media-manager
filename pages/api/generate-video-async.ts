import type { NextApiRequest, NextApiResponse } from 'next';
import { getBrandIdentity } from '../../lib/firestore';

// Async video generation - starts job and returns immediately
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).send('Method not allowed');
  }

  let parsedBody: Record<string, any>;
  try {
    parsedBody = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  } catch (error) {
    console.error('Failed to parse request body:', error);
    return res.status(400).json({ error: 'Invalid request body format' });
  }

  const apiKey = process.env.HEYGEN_API_KEY;
  
  if (!apiKey) {
    return res.status(500).json({ 
      error: 'Server missing HEYGEN_API_KEY environment variable',
      details: 'Please add HEYGEN_API_KEY to your .env.local file'
    });
  }

  const prompt = parsedBody.prompt?.trim();
  const campaignContext = parsedBody.campaignContext;
  const firebaseUid = parsedBody.firebaseUid;

  if (!prompt || !firebaseUid) {
    return res.status(400).json({ error: 'Prompt and Firebase UID are required' });
  }

  // Fetch brand identity
  let brandInfo;
  try {
    brandInfo = await getBrandIdentity(firebaseUid);
    if (!brandInfo) {
      return res.status(400).json({ error: 'Brand information not found' });
    }
  } catch (e) {
    console.error('Failed to fetch brand info:', e);
    return res.status(500).json({ error: 'Failed to fetch brand information' });
  }

  // Create a concise 10-second video script
  const brandSnippet = brandInfo.description.substring(0, 100);
  const campaignSnippet = (campaignContext || prompt).substring(0, 100);
  const videoScript = `${brandSnippet}. ${campaignSnippet}`.substring(0, 200);

  try {
    console.log('🎥 Starting async video generation with HeyGen API...');
    console.log('📝 Video script (optimized for ~10 seconds):', videoScript);

    // Start video generation with HeyGen
    const heyGenResponse = await fetch('https://api.heygen.com/v2/video/generate', {
      method: 'POST',
      headers: {
        'X-Api-Key': apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        video_inputs: [{
          character: {
            type: "avatar",
            avatar_id: "Daisy-inskirt-20220818",
            avatar_style: "normal"
          },
          voice: {
            type: "text",
            input_text: videoScript,
            voice_id: "2d5b0e6cf36f460aa7fc47e3eee4ba54",
            speed: 1.0
          },
          background: {
            type: "color",
            value: "#008000"
          }
        }],
        dimension: {
          width: 1280,
          height: 720
        }
      })
    });

    if (!heyGenResponse.ok) {
      const error = await heyGenResponse.json();
      throw new Error(`HeyGen API error: ${error.message || heyGenResponse.statusText}`);
    }

    const heyGenData = await heyGenResponse.json();
    const videoId = heyGenData.data?.video_id;

    if (!videoId) {
      throw new Error('No video_id returned from HeyGen API');
    }

    console.log('✅ Video generation started successfully, video_id:', videoId);

    // Return immediately with job ID
    return res.status(200).json({
      success: true,
      videoId,
      status: 'processing',
      message: 'Video generation started. Use /api/video-status to check progress.',
      estimatedTime: '2-5 minutes'
    });

  } catch (error: any) {
    console.error('Error starting video generation:', error);
    return res.status(500).json({
      error: 'Failed to start video generation',
      details: error?.message || error
    });
  }
}