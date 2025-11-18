import type { NextApiRequest, NextApiResponse } from 'next';
import { getPool } from '../../../lib/db';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }
  const uid = req.cookies['fl_auth'];
  if (!uid) return res.status(200).json({ user: null });
  try {
    const pool = getPool();
    const client = await pool.connect();
    try {
      const { rows } = await client.query('SELECT id, email, name FROM users WHERE id=$1', [Number(uid)]);
      if (!rows.length) return res.status(200).json({ user: null });
      return res.status(200).json({ user: rows[0] });
    } finally {
      client.release();
    }
  } catch (e: any) {
    return res.status(500).json({ message: 'Server error' });
  }
}

