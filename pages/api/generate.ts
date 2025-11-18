import type { NextApiRequest, NextApiResponse } from 'next';

// Expects process.env.GOOGLE_API_KEY
// Calls Gemini to generate ONE short sentence (a hook) and returns it as plain text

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

  const body = (req.body || {}) as Record<string, string | undefined>;
  const businessName = body.businessName || '';
  const description = body.description || '';
  const industry = body.industry || '';
  const targetAudience = body.targetAudience || '';
  const tone = body.tone || 'friendly and persuasive';
  const goals = body.goals || 'increase conversions and signups';
  const website = body.website || '';
  const keywords = body.keywords || '';

  const prompt = `You are a world-class marketing copywriter.
Generate a single, punchy, high-converting sentence (max 12 words) for the business below. It must stand alone with no quotes, no prefixes, and no extra text.

Business Name: ${businessName}
Industry: ${industry}
Target Audience: ${targetAudience}
Primary Goals: ${goals}
Tone of Voice: ${tone}
Website: ${website}
Keywords: ${keywords}

Business Description:
${description}

Return only the sentence. No JSON. No additional commentary.`;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}` , {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt }
            ]
          }
        ]
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(500).send(`Gemini error: ${errText}`);
    }

    const data = await response.json();
    let text: string = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';

    // Clean up: remove accidental quotes, code fences, extra whitespace/newlines
    text = String(text)
      .replace(/^```[a-zA-Z]*\n?|```$/g, '')
      .replace(/^"|"$/g, '')
      .replace(/^'|'$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!text) {
      text = 'Discover effortless value—instantly.'; // fallback
    }

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(200).send(text);
  } catch (error: any) {
    return res.status(500).send(error?.message || 'Unexpected server error');
  }
} 