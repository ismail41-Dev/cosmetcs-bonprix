import { Router } from 'express';

export function createWilayasRouter(db) {
  const router = Router();

  router.get('/', async (_req, res, next) => {
    try {
      const [rows] = await db.query(
        `SELECT code, name_fr, name_ar, name_en, home_fee_dzd, stopdesk_fee_dzd, estimated_days
         FROM wilayas
         WHERE is_active = 1
         ORDER BY code ASC`
      );
      res.json({ wilayas: rows });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
