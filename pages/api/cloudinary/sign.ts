import type { NextApiRequest, NextApiResponse } from 'next';
import crypto from 'crypto';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const cloud_name = process.env.CLOUDINARY_CLOUD_NAME || '';
  const api_key = process.env.CLOUDINARY_API_KEY || '';
  const api_secret = process.env.CLOUDINARY_API_SECRET || '';
  if (!cloud_name || !api_key || !api_secret) {
    return res.status(500).json({ message: 'Cloudinary env vars missing' });
  }

  const { folder: bodyFolder, public_id } = (req.body || {}) as { folder?: string; public_id?: string };
  const envFolder = process.env.NODE_ENV === 'production' ? 'futurelabs/prod' : 'futurelabs/dev';
  // Get Firebase UID from request body
  const { firebaseUid } = req.body || {};
  const baseFolder = firebaseUid ? `${envFolder}/users/${firebaseUid}` : envFolder;
  const folder = String(bodyFolder ? `${baseFolder}/${bodyFolder}` : baseFolder);
  const timestamp = Math.floor(Date.now() / 1000);

  // Build parameters to sign. Only include defined keys.
  const params: Record<string, string | number> = { folder, timestamp };
  if (public_id) params.public_id = public_id;

  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  const signature = crypto
    .createHash('sha1')
    .update(toSign + api_secret)
    .digest('hex');

  return res.status(200).json({ signature, timestamp, api_key, cloud_name, folder });
}
