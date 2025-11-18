import type { NextApiRequest, NextApiResponse } from 'next';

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
    const imageUrl = "https://picsum.photos/1080/1080";
    const caption = "Test post from my scheduling system! 🚀 #automation";

    // Test different parameter combinations to see what Instagram accepts
    const tests = [
      {
        name: "Basic image_url only",
        params: {
          image_url: imageUrl,
          access_token: token
        }
      },
      {
        name: "With caption",
        params: {
          image_url: imageUrl,
          caption: caption,
          access_token: token
        }
      },
      {
        name: "Try different image URL",
        params: {
          image_url: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1080&h=1080&fit=crop",
          caption: caption,
          access_token: token
        }
      }
    ];

    const results = [];

    for (const test of tests) {
      try {
        const params = new URLSearchParams();
        Object.entries(test.params).forEach(([key, value]) => {
          if (value !== undefined) {
            params.append(key, String(value));
          }
        });
        
        console.log(`Testing: ${test.name}`);
        console.log('Params:', test.params);
        
        const response = await fetch('https://graph.instagram.com/me/media', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: params.toString(),
        });

        const data = await response.json();
        
        results.push({
          test: test.name,
          success: response.ok,
          status: response.status,
          params: test.params,
          response: data
        });

        if (response.ok) {
          // If successful, try to get container status
          const containerId = data.id;
          const statusResponse = await fetch(
            `https://graph.instagram.com/${containerId}?fields=id,status_code&access_token=${token}`
          );
          const statusData = await statusResponse.json();
          
          (results[results.length - 1] as any).containerStatus = statusData;
        }

      } catch (error: any) {
        results.push({
          test: test.name,
          success: false,
          error: error.message,
          params: test.params
        });
      }
    }

    return res.status(200).json({
      message: 'Instagram container creation debug',
      results,
      recommendations: [
        'Check which parameter combination works',
        'Verify image URL is directly accessible',
        'Ensure image meets Instagram requirements (1:1 to 4:5 aspect ratio, JPG/PNG, max 8MB)',
        'Try different image URLs to isolate the issue'
      ]
    });

  } catch (error: any) {
    return res.status(500).json({
      message: 'Debug failed',
      error: error.message
    });
  }
}