import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { healthHandler, flightsSearchHandler } from './handlers/flights';
import {
  listAlertsHandler,
  createAlertHandler,
  patchAlertHandler,
  deleteAlertHandler,
  checkAlertsHandler,
} from './handlers/alerts';
import {
  getProfileHandler,
  patchProfileHandler,
  notifyEmailHandler,
} from './handlers/profile';

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '256kb' }));

const send = (res: express.Response) => (result: { status: number; body: unknown }) => {
  res.status(result.status).json(result.body);
};

app.get('/api/health', async (_req, res) => send(res)(await healthHandler()));

app.post('/api/flights/search', async (req, res) =>
  send(res)(await flightsSearchHandler(req.body, req.headers)),
);

app.get('/api/alerts', async (req, res) => send(res)(await listAlertsHandler(req.headers)));
app.post('/api/alerts', async (req, res) =>
  send(res)(await createAlertHandler(req.body, req.headers)),
);
app.patch('/api/alerts/:id', async (req, res) =>
  send(res)(await patchAlertHandler(req.params.id, req.body, req.headers)),
);
app.delete('/api/alerts/:id', async (req, res) =>
  send(res)(await deleteAlertHandler(req.params.id, req.headers)),
);
app.post('/api/alerts/check', async (req, res) =>
  send(res)(await checkAlertsHandler(req.headers)),
);

app.get('/api/profile', async (req, res) => send(res)(await getProfileHandler(req.headers)));
app.patch('/api/profile', async (req, res) =>
  send(res)(await patchProfileHandler(req.body, req.headers)),
);

app.post('/api/notifications/email', async (req, res) =>
  send(res)(await notifyEmailHandler(req.body, req.headers)),
);

const PORT = Number(process.env.PORT ?? 8787);
app.listen(PORT, () => {
  console.log(`[splp-api] listening on :${PORT}`);
});
