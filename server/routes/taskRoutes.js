import { Router } from 'express';
import {
  listTasks,
  createTask,
  updateTask,
  markTaskMissed,
  deleteTask,
} from '../controllers/taskController.js';
import { requireAuth } from '../middleware/auth.js';
import { verifyOrigin, verifyCsrf } from '../middleware/csrf.js';
import { validateBody, validateParams } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.js';
import { createTaskSchema, updateTaskSchema } from '../validators/taskValidators.js';

const router = Router();

router.use(requireAuth);
router.get('/', listTasks);
router.post('/', verifyOrigin, verifyCsrf, validateBody(createTaskSchema), createTask);
router.patch(
  '/:id',
  verifyOrigin,
  verifyCsrf,
  validateParams(idParamSchema),
  validateBody(updateTaskSchema),
  updateTask
);
router.post('/:id/miss', verifyOrigin, verifyCsrf, validateParams(idParamSchema), markTaskMissed);
router.delete('/:id', verifyOrigin, verifyCsrf, validateParams(idParamSchema), deleteTask);

export default router;
