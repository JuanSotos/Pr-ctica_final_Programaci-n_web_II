import { Router } from 'express';
import authMiddleware from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.js';
import validateQuery from '../middleware/validate-query.js';
import {
  createDeliveryNoteSchema,
  listDeliveryNotesQuerySchema
} from '../validators/deliverynote.validator.js';
import * as ctrl from '../controllers/deliverynote.controller.js';

const router = Router();

router.use(authMiddleware);

router.post('/', validate(createDeliveryNoteSchema), ctrl.createDeliveryNote);
router.get('/', validateQuery(listDeliveryNotesQuerySchema), ctrl.listDeliveryNotes);
router.get('/pdf/:id', ctrl.downloadDeliveryNotePdf);
router.get('/:id', ctrl.getDeliveryNote);
router.delete('/:id', ctrl.deleteDeliveryNote);

export default router;
