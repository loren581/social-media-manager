import type { NextApiRequest, NextApiResponse } from 'next';
import { GoogleGenAI } from "@google/genai";
import { getUserByFirebaseUid, getBrandIdentity } from '../../lib/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).send('Method not allowed');
  }

  const apiKey = process.env.NANOBANA_API_KEY;
  if (!apiKey) {
    return res.status(500).send('Server missing NANOBANA_API_KEY environment variable');
  }

  const { firebaseUid, campaignContext, previousPosts = [] } = req.body;

  if (!firebaseUid) {
    return res.status(400).json({ error: 'Firebase UID is required' });
  }

  try {
    // Get user's brand identity
    const brandIdentity = await getBrandIdentity(firebaseUid);
    if (!brandIdentity) {
      return res.status(404).json({ error: 'Brand identity not found' });
    }

    // Initialize Gemini
    const ai = new GoogleGenAI({ apiKey });

    // Analyze previous posts to understand patterns
    const previousPostsText = previousPosts.length > 0 
      ? `Previous posts: ${previousPosts.slice(-5).map((p: any) => p.caption).join(' | ')}`
      : 'No previous posts available.';

    // Create enrichment prompt
    const enrichmentPrompt = `Analyze this brand and create a detailed image prompt:

BRAND IDENTITY:
- Business: ${brandIdentity.description}
- Industry: ${brandIdentity.industry}
- Tone: ${brandIdentity.tone}
- Style: ${brandIdentity.style}
- Values: ${brandIdentity.values}
- Colors: ${brandIdentity.colors?.join(', ') || 'Not specified'}
- Tagline: ${brandIdentity.tagline || 'Not specified'}

CAMPAIGN CONTEXT:
${campaignContext}

PREVIOUS POSTS ANALYSIS:
${previousPostsText}

Create a detailed image prompt that:
1. Reflects the brand's visual identity and values
2. Matches the campaign context
3. Maintains consistency with previous posts' style
4. Uses the brand colors where appropriate
5. Conveys the right tone and emotion

Return ONLY the image prompt, optimized for AI image generation. Make it specific, visual, and brand-aligned.`;

    console.log('🔍 Enriching prompt with brand analysis...');

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ text: enrichmentPrompt }],
    });

    const enrichedPrompt = response.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!enrichedPrompt) {
      throw new Error('No enriched prompt generated');
    }

    console.log('✨ Prompt enriched successfully');

    return res.status(200).json({
      enrichedPrompt,
      brandAnalysis: {
        businessName: brandIdentity.description?.split(' ')[0] || 'Business',
        industry: brandIdentity.industry,
        colors: brandIdentity.colors,
        tone: brandIdentity.tone,
        previousPostsCount: previousPosts.length
      }
    });

  } catch (error: any) {
    console.error('Error enriching prompt:', error);
    return res.status(500).json({ 
      error: 'Failed to enrich prompt', 
      details: error?.message || error 
    });
  }
}