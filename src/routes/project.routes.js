import { Router } from 'express';
import authMiddleware from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.js';
import validateQuery from '../middleware/validate-query.js';
import {
  createProjectSchema,
  updateProjectSchema,
  listProjectsQuerySchema
} from '../validators/project.validator.js';
import * as ctrl from '../controllers/project.controller.js';

const router = Router();

router.use(authMiddleware);

router.get('/archived', ctrl.listArchivedProjects);
router.patch('/:id/restore', ctrl.restoreProject);
router.post('/', validate(createProjectSchema), ctrl.createProject);
router.put('/:id', validate(updateProjectSchema), ctrl.updateProject);
router.get('/', validateQuery(listProjectsQuerySchema), ctrl.listProjects);
router.get('/:id', ctrl.getProject);
router.delete('/:id', ctrl.deleteProject);

export default router;
