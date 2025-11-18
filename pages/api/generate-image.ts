import type { NextApiRequest, NextApiResponse } from 'next';
import { GoogleGenAI } from "@google/genai";
import { randomUUID } from 'crypto';

// Uses Gemini for AI image generation
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).send('Method not allowed');
  }

  const apiKey = process.env.NANOBANA_API_KEY;
  if (!apiKey) {
    return res.status(500).send('Server missing NANOBANA_API_KEY environment variable');
  }
  // Debug: log part of the API key to verify it's loaded
  console.log('🔑 Loaded Gemini API key:', apiKey?.slice(0, 4) + '...' + apiKey?.slice(-4));

  const body = (req.body || {}) as Record<string, string | undefined>;
  // Use the prompt provided by Gemini enrichment, validate it
  const prompt = body.prompt?.trim();
  if (!prompt) {
    console.error('No valid prompt provided from Gemini enrichment.');
    return res.status(400).json({ error: 'No valid prompt provided. Please supply a concise image prompt.' });
  }
  const width = Number(body.width) || 512;
  const height = Number(body.height) || 512;
  const num_images = Number(body.num_images) || 1;
  const model = body.model || 'civitai:102438@133677';

  try {
    // Initialize Gemini API
    const ai = new GoogleGenAI({ apiKey });
    const taskUUID = randomUUID();
    
    console.log('🎨 Generating image with Gemini:', prompt);

    // Generate the image using Gemini
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image-preview",
      contents: [{ text: prompt }],
    });

    if (!response || !response.candidates?.[0]?.content?.parts) {
      console.error('No image data in Gemini response:', response);
      return res.status(500).json({ error: 'Failed to generate image - no data in response' });
    }

    // Process the image data - return base64 data URL (no file system operations)
    let imageURL = '';
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData?.data) {
        const imageData = part.inlineData.data;
        imageURL = `data:image/png;base64,${imageData}`;
        console.log('✨ Image generated successfully with Gemini');
        break;
      }
    }

    if (!imageURL) {
      return res.status(500).json({ error: 'No image data found in response' });
    }

    return res.status(200).json({
      imageURL,
      taskUUID,
      imageUUID: taskUUID
    });
  } catch (error: any) {
    console.error('Error generating image with Gemini:', error);
    return res.status(500).json({ error: 'Failed to generate image with Gemini', details: error?.message || error });
  }
}
