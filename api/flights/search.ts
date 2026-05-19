import type { VercelRequest, VercelResponse } from '@vercel/node';
import { flightsSearchHandler } from '../../server/handlers/flights';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const result = await flightsSearchHandler(req.body, req.headers);
  res.status(result.status).json(result.body);
}
