import { Router } from 'express';
import authMiddleware from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.js';
import validateQuery from '../middleware/validate-query.js';
import {
  createClientSchema,
  updateClientSchema,
  listClientsQuerySchema
} from '../validators/client.validator.js';
import * as ctrl from '../controllers/client.controller.js';

const router = Router();

router.use(authMiddleware);

router.get('/archived', ctrl.listArchivedClients);
router.patch('/:id/restore', ctrl.restoreClient);
router.post('/', validate(createClientSchema), ctrl.createClient);
router.put('/:id', validate(updateClientSchema), ctrl.updateClient);
router.get('/', validateQuery(listClientsQuerySchema), ctrl.listClients);
router.get('/:id', ctrl.getClient);
router.delete('/:id', ctrl.deleteClient);

export default router;
