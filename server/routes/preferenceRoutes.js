import { Router } from 'express';
import { getPreferences, updatePreferences } from '../controllers/preferenceController.js';
import { requireAuth } from '../middleware/auth.js';
import { verifyOrigin, verifyCsrf } from '../middleware/csrf.js';
import { validateBody } from '../middleware/validate.js';
import { updatePreferencesSchema } from '../validators/authValidators.js';

const router = Router();

router.use(requireAuth);
router.get('/', getPreferences);
router.patch('/', verifyOrigin, verifyCsrf, validateBody(updatePreferencesSchema), updatePreferences);

export default router;
