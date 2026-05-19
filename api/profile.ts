import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getProfileHandler, patchProfileHandler } from '../server/handlers/profile';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    const result = await getProfileHandler(req.headers);
    return res.status(result.status).json(result.body);
  }
  if (req.method === 'PATCH') {
    const result = await patchProfileHandler(req.body, req.headers);
    return res.status(result.status).json(result.body);
  }
  res.status(405).json({ error: 'Method not allowed' });
}
