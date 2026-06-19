// HTTP layer for /api/progress (TickFit core loop). All routes require auth.
import { Router, type Response } from 'express';
import { requireAuth, type AuthedRequest } from '../auth/require-auth.js';
import { ProgressService } from './progress-service.js';

export function createProgressRouter(service: ProgressService): Router {
  const router = Router();
  router.use(requireAuth); // every progress route needs a valid access token

  // GET /api/progress/today — current daily state for the user.
  router.get('/today', async (req: AuthedRequest, res: Response, next) => {
    try {
      res.json(await service.getToday(req.userId!));
    } catch (err) {
      next(err);
    }
  });

  // POST /api/progress/complete — mark the next unlocked exercise done.
  router.post('/complete', async (req: AuthedRequest, res: Response, next) => {
    try {
      res.json(await service.complete(req.userId!));
    } catch (err) {
      next(err);
    }
  });

  return router;
}
