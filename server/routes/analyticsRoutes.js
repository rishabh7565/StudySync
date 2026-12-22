import { Router } from 'express';
import { getAnalytics, exportStudyCsv } from '../controllers/analyticsController.js';
import { requireAuth } from '../middleware/auth.js';

import { validateQuery } from '../middleware/validate.js';
import { reportQuery } from '../validators/analyticsValidators.js';

const router = Router();

router.use(requireAuth, validateQuery(reportQuery));
router.get('/', getAnalytics);
router.get('/export/csv', exportStudyCsv);

export default router;
