import type { VercelRequest, VercelResponse } from '@vercel/node';
import { patchAlertHandler, deleteAlertHandler } from '../../server/handlers/alerts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const id = Array.isArray(req.query.id) ? req.query.id[0] : req.query.id;
  if (!id) return res.status(400).json({ error: 'Missing id' });

  if (req.method === 'PATCH') {
    const result = await patchAlertHandler(id, req.body, req.headers);
    return res.status(result.status).json(result.body);
  }
  if (req.method === 'DELETE') {
    const result = await deleteAlertHandler(id, req.headers);
    return res.status(result.status).json(result.body);
  }
  res.status(405).json({ error: 'Method not allowed' });
}
