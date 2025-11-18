import type { NextApiRequest, NextApiResponse } from 'next';
import { getPool } from '../../../lib/db';
import bcrypt from 'bcryptjs';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const { email, password } = req.body || {};
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return res.status(400).json({ message: 'Valid email required' });
  }
  if (!password || typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }

  try {
    const pool = getPool();
    const client = await pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          created_at TIMESTAMP DEFAULT NOW()
        )
      `);
      const { rows } = await client.query(
        'SELECT id, password_hash FROM users WHERE email=$1',
        [email]
      );
      if (!rows.length) return res.status(401).json({ message: 'Invalid credentials' });
      const user = rows[0];
      const ok = await bcrypt.compare(password, user.password_hash);
      if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

      const isProd = process.env.NODE_ENV === 'production';
      // 30 days
      const cookie = [
        `fl_auth=${encodeURIComponent(String(user.id))}`,
        'Path=/',
        'Max-Age=2592000',
        'SameSite=Lax',
        isProd ? 'Secure' : '',
        'HttpOnly',
      ].filter(Boolean).join('; ');
      res.setHeader('Set-Cookie', cookie);
      return res.status(200).json({ ok: true });
    } finally {
      client.release();
    }
  } catch (e: any) {
    console.error('Login error:', e);
    return res.status(500).json({ message: 'Server error' });
  }
}
