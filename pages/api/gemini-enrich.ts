import type { NextApiRequest, NextApiResponse } from 'next';

const MODEL = 'gemini-2.0-flash';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Server missing GOOGLE_API_KEY' });
  }

  const body = (req.body || {}) as Record<string, any>;
  const businessInfo = body.businessInfo;
  const businessName = body.businessName;

  if (!businessInfo || !businessName) {
    return res.status(400).json({ error: 'businessInfo and businessName are required' });
  }

  try {
    // Create a specific prompt for generating an image-friendly description
    const prompt = `Based on this business information for ${businessName}:
      "${businessInfo}"
      
      Write a short, vivid image prompt (maximum 20 words) that describes:
      1. The main visual elements needed for the logo or brand image
      2. The style and colors that match the brand's personality
      3. The overall mood or feeling to convey
      
      Make it suitable for an AI image generator. Focus on visual details only.`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }]
            }
          ]
        })
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return res.status(500).json({ error: 'Gemini error', details: errText });
    }

    const data = await geminiRes.json();

    // 🔎 Log the full Gemini response
    console.log('🔎 Full Gemini response:', JSON.stringify(data, null, 2));

    // Log all candidate texts (if Gemini returns multiple)
    if (Array.isArray(data?.candidates)) {
      data.candidates.forEach((c: any, i: number) => {
        console.log(`✨ Candidate ${i}:`, c?.content?.parts?.[0]?.text || '');
      });
    }

    // Extract the first candidate's text
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    console.log('✨ Raw Gemini text (first candidate):', rawText);

    // Clean up the text for returning
    let imagePrompt = String(rawText)
      .replace(/^```[a-zA-Z]*\n?|```$/g, '')
      .replace(/^"|"$/g, '')
      .replace(/^'|'$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!imagePrompt) {
      imagePrompt = `Modern ${businessName} logo with bold colors and professional style.`;
    }

    return res.status(200).json({ imagePrompt });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gemini error', details: error?.message || 'Unexpected server error' });
  }
}
