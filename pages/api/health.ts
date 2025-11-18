import type { NextApiRequest, NextApiResponse } from 'next'

export default function handler(_req: NextApiRequest, res: NextApiResponse) {
  // Simple liveness check: no DB, no external deps
  res.status(200).send('ok')
}

