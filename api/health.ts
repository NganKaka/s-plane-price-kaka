import type { VercelRequest, VercelResponse } from '@vercel/node';
import { healthHandler } from '../server/handlers/flights';

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  const result = await healthHandler();
  res.status(result.status).json(result.body);
}
