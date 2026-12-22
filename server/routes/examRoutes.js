import { Router } from 'express';
import { listExams, createExam, updateExam, deleteExam } from '../controllers/examController.js';
import { requireAuth } from '../middleware/auth.js';
import { verifyOrigin, verifyCsrf } from '../middleware/csrf.js';
import { validateBody, validateParams } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.js';
import { createExamSchema, updateExamSchema } from '../validators/trackerValidators.js';

const router = Router();

router.use(requireAuth);
router.get('/', listExams);
router.post('/', verifyOrigin, verifyCsrf, validateBody(createExamSchema), createExam);
router.patch(
  '/:id',
  verifyOrigin,
  verifyCsrf,
  validateParams(idParamSchema),
  validateBody(updateExamSchema),
  updateExam
);
router.delete('/:id', verifyOrigin, verifyCsrf, validateParams(idParamSchema), deleteExam);

export default router;
