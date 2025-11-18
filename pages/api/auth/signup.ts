import type { NextApiRequest, NextApiResponse } from 'next';
import { getPool } from '../../../lib/db';
import bcrypt from 'bcryptjs';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const { name, email, password } = req.body || {};
  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    return res.status(400).json({ message: 'Name is required' });
  }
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

      const { rows: existing } = await client.query('SELECT 1 FROM users WHERE email=$1', [email]);
      if (existing.length) return res.status(409).json({ message: 'Email already registered' });

      const saltRounds = 12;
      const password_hash = await bcrypt.hash(password, saltRounds);
      const { rows } = await client.query(
        'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
        [name.trim(), email.trim().toLowerCase(), password_hash]
      );

      const userId = rows[0]?.id;
      const isProd = process.env.NODE_ENV === 'production';
      const cookie = [
        `fl_auth=${encodeURIComponent(String(userId))}`,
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
    console.error('Signup error:', e);
    return res.status(500).json({ message: 'Server error' });
  }
}

