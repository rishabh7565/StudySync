import { Router } from 'express';
import {
  listAssignments,
  createAssignment,
  updateAssignment,
  deleteAssignment,
} from '../controllers/assignmentController.js';
import { requireAuth } from '../middleware/auth.js';
import { verifyOrigin, verifyCsrf } from '../middleware/csrf.js';
import { validateBody, validateParams } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.js';
import { createAssignmentSchema, updateAssignmentSchema } from '../validators/trackerValidators.js';

const router = Router();

router.use(requireAuth);
router.get('/', listAssignments);
router.post('/', verifyOrigin, verifyCsrf, validateBody(createAssignmentSchema), createAssignment);
router.patch(
  '/:id',
  verifyOrigin,
  verifyCsrf,
  validateParams(idParamSchema),
  validateBody(updateAssignmentSchema),
  updateAssignment
);
router.delete('/:id', verifyOrigin, verifyCsrf, validateParams(idParamSchema), deleteAssignment);

export default router;
