import { Router } from 'express';
import { getAnalytics, exportStudyCsv } from '../controllers/analyticsController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/', getAnalytics);
router.get('/export/csv', exportStudyCsv);

export default router;
