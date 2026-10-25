import { Router } from 'express';
import * as C from './Recommendation.Controller.js';

const router = Router();

// Simple limiter: at most 10 requests per minute per visitor (AI calls cost money)
const hits = new Map();
const limit = (req, res, next) => {
  const now = Date.now();
  const recent = (hits.get(req.ip) || []).filter((t) => now - t < 60_000);
  if (recent.length >= 10) return res.status(429).json({ success: false, message: 'Too many requests — please try again in a minute' });
  hits.set(req.ip, [...recent, now]);
  next();
};

// Public. body: { divisionId, budget: '$'|'$$'|'$$$', cuisine, dietary: ['halal'], near, groupSize, notes }
router.post('/restaurants', limit, C.restaurants);

export default router;
