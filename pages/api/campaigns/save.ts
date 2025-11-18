import type { NextApiRequest, NextApiResponse } from 'next';
import { saveCampaign } from '../../../lib/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const { firebaseUid, context, goals, start_date, end_date, frequency } = req.body || {};
  if (!firebaseUid || !context || !start_date || !end_date) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  try {
    const campaignId = await saveCampaign({
      firebaseUid,
      context,
      goals: Array.isArray(goals) ? goals : [],
      startDate: start_date,
      endDate: end_date,
      frequency: frequency || ''
    });

    return res.status(200).json({ campaignId });
  } catch (e: any) {
    console.error('campaign save error:', e);
    return res.status(500).json({ message: 'Server error' });
  }
}

