import type { NextApiRequest, NextApiResponse } from 'next';
import { saveBrandIdentity } from '../../../lib/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const { firebaseUid, description, industry, tone, style, values, website, phone, address, tagline, colors, logo_url, image_previews } = req.body || {};
  
  if (!firebaseUid) {
    return res.status(400).json({ message: 'Firebase UID required' });
  }

  try {
    await saveBrandIdentity({
      firebaseUid,
      description: description || '',
      industry: industry || '',
      tone: tone || '',
      style: style || '',
      values: values || '',
      website: website || '',
      phone: phone || '',
      address: address || '',
      tagline: tagline || '',
      colors: Array.isArray(colors) ? colors : [],
      logoUrl: logo_url || '',
      imagePreviews: Array.isArray(image_previews) ? image_previews : []
    });

    return res.status(200).json({ ok: true });
  } catch (e: any) {
    console.error('Brand save error:', e);
    return res.status(500).json({ message: 'Server error' });
  }
}

