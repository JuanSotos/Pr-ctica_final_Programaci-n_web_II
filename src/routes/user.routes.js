import { Router } from 'express';
import * as userCtrl from '../controllers/user.controller.js';
import authMiddleware from '../middleware/auth.middleware.js';
import authorize from '../middleware/role.middleware.js';
import validate from '../middleware/validate.js';
import upload from '../middleware/upload.js';
import {
  registerSchema,
  validationSchema,
  loginSchema,
  personalDataSchema,
  companySchema,
  changePasswordSchema,
  refreshTokenSchema,
  inviteSchema,
} from '../validators/user.validator.js';

const router = Router();
router.post('/register', validate(registerSchema), userCtrl.register);
router.put('/validation', authMiddleware, validate(validationSchema), userCtrl.validateEmail);
router.post('/login', validate(loginSchema), userCtrl.login);
router.put('/register', authMiddleware, validate(personalDataSchema), userCtrl.updatePersonalData);
router.patch('/company', authMiddleware, validate(companySchema), userCtrl.updateCompany);
router.patch('/logo', authMiddleware, upload.single('logo'), userCtrl.uploadLogo);
router.get('/', authMiddleware, userCtrl.getUser);
router.post('/refresh', validate(refreshTokenSchema), userCtrl.refreshToken);
router.post('/logout', authMiddleware, userCtrl.logout);
router.delete('/', authMiddleware, userCtrl.deleteUser);
router.put('/password', authMiddleware, validate(changePasswordSchema), userCtrl.changePassword);
router.post('/invite', authMiddleware, authorize('admin'), validate(inviteSchema), userCtrl.inviteUser);

export default router;
