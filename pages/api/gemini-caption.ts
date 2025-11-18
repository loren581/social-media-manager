import type { NextApiRequest, NextApiResponse } from 'next';

// Expects process.env.GOOGLE_API_KEY
const MODEL = 'gemini-2.0-flash';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).send('Method not allowed');
  }

  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    return res.status(500).send('Server missing GOOGLE_API_KEY');
  }

  const body = (req.body || {}) as Record<string, any>;
  const image = body.image;
  let text = body.text;

  // If the request is for an image prompt, override text with a specific instruction
    text = `Write a short, vivid image prompt for generating a logo for a burger shop called '${body.brandName}'. The prompt should be suitable for an AI image generator and describe the desired style, colors, and main elements in one sentence.`;
  

  // If image is provided, generate a caption for the image
  if (image) {
    try {
      let imageBase64 = image;
      let mimeType = 'image/jpeg';
      // Detect mime type and strip prefix if present
      if (image.startsWith('data:image/')) {
        const match = image.match(/^data:(image\/(jpeg|png));base64,(.*)$/);
        if (match) {
          mimeType = match[1];
          imageBase64 = match[3];
        } else {
          // fallback: strip prefix
          imageBase64 = image.split(',')[1];
        }
      } else {
        // If it's a URL, fetch and convert to base64
        const response = await fetch(image);
        const buffer = await response.arrayBuffer();
        imageBase64 = Buffer.from(buffer).toString('base64');
      }
      const prompt = 'Write a cool, creative, short sentence for this image.';
      const geminiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-vision:generateContent?key=${apiKey}` , {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { inline_data: { mime_type: mimeType, data: imageBase64 } },
                { text: prompt }
              ]
            }
          ]
        })
      });
      if (!geminiRes.ok) {
        const errText = await geminiRes.text();
        return res.status(500).json({ error: 'Gemini error', details: errText });
      }
      const data = await geminiRes.json();
      let caption: string = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      caption = String(caption)
        .replace(/^```[a-zA-Z]*\n?|```$/g, '')
        .replace(/^"|"$/g, '')
        .replace(/^'|'$/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!caption) {
        caption = 'A visual story for your brand.';
      }
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      return res.status(200).send(caption);
    } catch (error: any) {
      return res.status(500).json({ error: 'Gemini error', details: error?.message || 'Unexpected server error' });
    }
  }

  // If text is provided, enrich the text
  if (text) {
    try {
      const geminiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}` , {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text }
              ]
            }
          ]
        })
      });
      if (!geminiRes.ok) {
  const errText = await geminiRes.text();
  return res.status(500).json({ error: 'Gemini error', details: errText });
      }
      const data = await geminiRes.json();
      let caption: string = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      caption = String(caption)
        .replace(/^```[a-zA-Z]*\n?|```$/g, '')
        .replace(/^"|"$/g, '')
        .replace(/^'|'$/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!caption) {
        caption = 'A modern, bold burger shop logo.';
      }
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      return res.status(200).send(caption);
    } catch (error: any) {
      return res.status(500).send(error?.message || 'Unexpected server error');
    }
  }

  // Test Gemini API with a simple prompt if no image or text is provided
  try {
    const geminiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}` , {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: 'Say hello' }
            ]
          }
        ]
      })
    });
    if (!geminiRes.ok) {
  const errText = await geminiRes.text();
  return res.status(500).json({ error: 'Gemini error', details: errText });
    }
    const data = await geminiRes.json();
    let caption: string = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    caption = String(caption)
      .replace(/^```[a-zA-Z]*\n?|```$/g, '')
      .replace(/^"|"$/g, '')
      .replace(/^'|'$/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!caption) {
      caption = 'Hello!';
    }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(200).send(caption);
  } catch (error: any) {
    return res.status(500).send(error?.message || 'Unexpected server error');
  }
}
