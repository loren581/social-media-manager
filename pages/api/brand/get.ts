import type { NextApiRequest, NextApiResponse } from 'next';
import { getBrandIdentity } from '../../../lib/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const { firebaseUid } = req.body || {};
  if (!firebaseUid) {
    return res.status(400).json({ message: 'Firebase UID required' });
  }

  try {
    const brand = await getBrandIdentity(firebaseUid);
    
    if (!brand) {
      return res.status(200).json({ brand: null });
    }

    // Convert to format expected by frontend
    const brandData = {
      description: brand.description,
      industry: brand.industry,
      tone: brand.tone,
      style: brand.style,
      values: brand.values,
      website: brand.website,
      phone: brand.phone,
      address: brand.address,
      tagline: brand.tagline,
      colors: brand.colors,
      logo_url: brand.logoUrl,
      image_previews: brand.imagePreviews
    };

    return res.status(200).json({ brand: brandData });
  } catch (e: any) {
    console.error('Brand get error:', e);
    return res.status(500).json({ message: 'Server error' });
  }
}

