import type { VercelRequest, VercelResponse } from '@vercel/node';
import { checkAlertsHandler } from '../../server/handlers/alerts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Vercel Cron sends GET; manual triggers use POST. Both go through the
  // same handler — auth is enforced inside (CRON_SECRET or signed-in user).
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const result = await checkAlertsHandler(req.headers);
  res.status(result.status).json(result.body);
}
