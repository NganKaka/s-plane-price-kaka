import type { VercelRequest, VercelResponse } from '@vercel/node';
import { listAlertsHandler, createAlertHandler } from '../../server/handlers/alerts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    const result = await listAlertsHandler(req.headers);
    return res.status(result.status).json(result.body);
  }
  if (req.method === 'POST') {
    const result = await createAlertHandler(req.body, req.headers);
    return res.status(result.status).json(result.body);
  }
  res.status(405).json({ error: 'Method not allowed' });
}
