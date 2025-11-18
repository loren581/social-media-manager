import type { NextApiRequest, NextApiResponse } from 'next';
import { getPool } from '../../../lib/db';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'PATCH') {
    res.setHeader('Allow', ['PATCH']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }
  const uid = req.cookies['fl_auth'];
  if (!uid) return res.status(401).json({ message: 'Unauthorized' });
  const { id, caption } = req.body || {};
  if (!id) return res.status(400).json({ message: 'Missing id' });
  try {
    const pool = getPool();
    const client = await pool.connect();
    try {
      await client.query('UPDATE posts SET caption=$1 WHERE id=$2 AND user_id=$3', [caption ?? null, Number(id), Number(uid)]);
      return res.status(200).json({ ok: true });
    } finally {
      client.release();
    }
  } catch (e: any) {
    console.error('post update error:', e);
    return res.status(500).json({ message: 'Server error' });
  }
}

