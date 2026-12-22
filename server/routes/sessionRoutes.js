import { Router } from 'express';
import { listSessions, createSession, deleteSession } from '../controllers/sessionController.js';
import { requireAuth } from '../middleware/auth.js';
import { verifyOrigin, verifyCsrf } from '../middleware/csrf.js';
import { validateQuery, validateBody, validateParams } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.js';
import { createSessionSchema, listSessionsSchema } from '../validators/sessionValidators.js';

const router = Router();

router.use(requireAuth);
router.get('/', validateQuery(listSessionsSchema), listSessions);
router.post('/', verifyOrigin, verifyCsrf, validateBody(createSessionSchema), createSession);
router.delete('/:id', verifyOrigin, verifyCsrf, validateParams(idParamSchema), deleteSession);

export default router;
