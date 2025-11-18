import type { NextApiRequest, NextApiResponse } from 'next';
import { getPool } from '../../lib/db';

const MODEL = 'gemini-2.0-flash';

type RequestBody = {
  businessName?: string;
  industry?: string;
  style?: string;
  description?: string;
  values?: string;
  tone?: string;
  tagline?: string;
  numPhotos?: number;
  campaignId?: number;
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Server missing GOOGLE_API_KEY' });
  }

  const body = (req.body || {}) as RequestBody;

  let {
    businessName,
    industry,
    style,
    description,
    values,
    tone,
    tagline,
    numPhotos,
    campaignId,
  } = body;

  // Ensure we have a count
  numPhotos = Math.max(1, Number(numPhotos || 0)) || 1;

  // If critical brand fields are missing, try fetching from DB using the authenticated user
  if (!businessName || !industry || !description || campaignId) {
    const uid = req.cookies['fl_auth'];
    if (!uid) {
      // Fall back to request body if provided; otherwise unauthorized when nothing to use
      if (!businessName || !industry) {
        return res.status(401).json({ error: 'Unauthorized', details: 'Missing auth cookie fl_auth' });
      }
    } else {
      try {
        const pool = getPool();
        const client = await pool.connect();
        try {
          // Brand identity for this user
          const brandQ = await client.query('SELECT description, industry, tone, style, values, tagline FROM brand_identity WHERE user_id=$1 LIMIT 1', [Number(uid)]);
          const brand = brandQ.rows?.[0] || {};
          businessName = businessName || (String(brand.description || '').split('\n')[0] || 'Business');
          industry = industry || brand.industry || 'General';
          style = style || brand.style || undefined;
          description = description || brand.description || undefined;
          values = values || brand.values || undefined;
          tone = tone || brand.tone || undefined;
          tagline = tagline || brand.tagline || undefined;

          // If campaignId provided, enrich with its context and goals
          if (campaignId) {
            const campQ = await client.query('SELECT context, goals FROM campaigns WHERE id=$1 AND user_id=$2 LIMIT 1', [Number(campaignId), Number(uid)]);
            const campaign = campQ.rows?.[0] || {};
            const ctx = campaign.context as string | undefined;
            const goals = Array.isArray(campaign.goals) ? campaign.goals as string[] : [];
            if (ctx || goals.length) {
              const extra = `\n\nCampaign Context: ${ctx || ''}\nCampaign Goals: ${(goals || []).join(', ')}`.trim();
              description = `${description || ''}${extra ? extra : ''}`.trim();
            }
          }
        } finally {
          client.release();
        }
      } catch (e: any) {
        // If DB lookup fails, continue with whatever we have
        console.error('gemini-sentence db fallback error:', e);
      }
    }
  }

  // Final guard: we need at least a businessName and industry
  if (!businessName || !industry) {
    return res.status(400).json({
      error: 'Required fields missing',
      details: 'businessName and industry are required (from request or DB)'
    });
  }

  try {
    const base = {
      businessName,
      industry,
      style: style || 'professional and friendly',
      description: description || '',
      values: values || 'quality and service',
      tone: tone || 'friendly and persuasive',
      tagline: tagline || '',
    };

    const promptTemplates = [
      `Write ONE short social media caption (max 15 words) for ${base.businessName}, a ${base.industry} business. Highlight: ${base.values}. Style: ${base.style}. Keep ${base.tone} tone. Do not include hashtags, multiple options, or explanations. Return only the caption text.`,
      `Give ONE catchy caption (max 15 words) for ${base.businessName}. Focus on: ${(base.description || 'exceptional service').slice(0, 200)} in the ${base.industry} field. No lists, no hashtags, no extra text — just the caption.`,
      `Produce ONE short and engaging caption (max 15 words) that shows ${base.businessName}'s ${base.industry} expertise and ${base.values}. Keep ${base.style} style. Output only the caption.`,
    ];

    const captions: string[] = [];
    for (let i = 0; i < numPhotos; i++) {
      const prompt = promptTemplates[i % promptTemplates.length];
      const geminiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      });

      if (!geminiRes.ok) {
        const errText = await geminiRes.text();
        throw new Error(`Gemini API error: ${errText}`);
      }

      const data = await geminiRes.json();
      let caption = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      caption = String(caption)
        .replace(/^```[a-zA-Z]*\n?|```$/g, '')
        .replace(/^"|"$/g, '')
        .replace(/^'|'$/g, '')
        .replace(/\s+/g, ' ')
        .replace(/^Caption:|^Here\'s a caption:|^Suggested caption:/i, '')
        .trim();

      if (!caption) {
        caption = `Check out what's new at ${base.businessName}!`;
      }

      captions.push(caption);
    }

    return res.status(200).json({ captions });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gemini error', details: error?.message || 'Unexpected server error' });
  }
}
