import { Router } from 'express';
import {
  getSchedule,
  generateSchedule,
  updateScheduleSlot,
  rescheduleMissedSlots,
} from '../controllers/scheduleController.js';
import { requireAuth } from '../middleware/auth.js';
import { verifyOrigin, verifyCsrf } from '../middleware/csrf.js';
import { validateBody } from '../middleware/validate.js';
import {
  generateScheduleSchema,
  rescheduleSchema,
  updateSlotSchema,
} from '../validators/scheduleValidators.js';

const router = Router();

router.use(requireAuth);
router.get('/', getSchedule);
router.post('/generate', verifyOrigin, verifyCsrf, validateBody(generateScheduleSchema), generateSchedule);
router.post(
  '/reschedule',
  verifyOrigin,
  verifyCsrf,
  validateBody(rescheduleSchema),
  rescheduleMissedSlots
);
router.patch(
  '/:weekStartDate/slots/:slotId',
  verifyOrigin,
  verifyCsrf,
  validateBody(updateSlotSchema),
  updateScheduleSlot
);

export default router;
