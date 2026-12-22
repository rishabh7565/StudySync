import { Router } from 'express';
import { listNotes, createNote, updateNote, deleteNote } from '../controllers/noteController.js';
import { requireAuth } from '../middleware/auth.js';
import { verifyOrigin, verifyCsrf } from '../middleware/csrf.js';
import { validateBody, validateParams } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.js';
import { createNoteSchema, updateNoteSchema } from '../validators/noteValidators.js';

const router = Router();

router.use(requireAuth);
router.get('/', listNotes);
router.post('/', verifyOrigin, verifyCsrf, validateBody(createNoteSchema), createNote);
router.patch(
  '/:id',
  verifyOrigin,
  verifyCsrf,
  validateParams(idParamSchema),
  validateBody(updateNoteSchema),
  updateNote
);
router.delete('/:id', verifyOrigin, verifyCsrf, validateParams(idParamSchema), deleteNote);

export default router;
