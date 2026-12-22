import { Router } from 'express';
import {
  listSubjects,
  getSubjectById,
  createSubject,
  updateSubject,
  deleteSubject,
  addModule,
  deleteModule,
  addTopic,
  updateTopic,
  deleteTopic,
} from '../controllers/subjectController.js';
import { requireAuth } from '../middleware/auth.js';
import { verifyOrigin, verifyCsrf } from '../middleware/csrf.js';
import { validateBody, validateParams } from '../middleware/validate.js';
import { idParamSchema, objectIdSchema } from '../validators/common.js';
import { z } from 'zod';
import {
  createSubjectSchema,
  updateSubjectSchema,
  addModuleSchema,
  createTopicSchema,
  updateTopicSchema,
} from '../validators/subjectValidators.js';

const router = Router();
const topicParamsSchema = z.object({ id: objectIdSchema, topicId: objectIdSchema });
const moduleParamsSchema = z.object({ id: objectIdSchema, moduleId: objectIdSchema });

router.use(requireAuth);

router.get('/', listSubjects);
router.post('/', verifyOrigin, verifyCsrf, validateBody(createSubjectSchema), createSubject);
router.get('/:id', validateParams(idParamSchema), getSubjectById);
router.patch(
  '/:id',
  verifyOrigin,
  verifyCsrf,
  validateParams(idParamSchema),
  validateBody(updateSubjectSchema),
  updateSubject
);
router.delete('/:id', verifyOrigin, verifyCsrf, validateParams(idParamSchema), deleteSubject);

router.post(
  '/:id/modules',
  verifyOrigin,
  verifyCsrf,
  validateParams(idParamSchema),
  validateBody(addModuleSchema),
  addModule
);
router.delete(
  '/:id/modules/:moduleId',
  verifyOrigin,
  verifyCsrf,
  validateParams(moduleParamsSchema),
  deleteModule
);

router.post(
  '/:id/topics',
  verifyOrigin,
  verifyCsrf,
  validateParams(idParamSchema),
  validateBody(createTopicSchema),
  addTopic
);
router.patch(
  '/:id/topics/:topicId',
  verifyOrigin,
  verifyCsrf,
  validateParams(topicParamsSchema),
  validateBody(updateTopicSchema),
  updateTopic
);
router.delete(
  '/:id/topics/:topicId',
  verifyOrigin,
  verifyCsrf,
  validateParams(topicParamsSchema),
  deleteTopic
);

export default router;
