import { Router } from 'express';
import * as auth from '../controllers/authController.js';
import { exigirLogin } from '../middlewares/auth.js';
import { asyncHandler } from '../middlewares/errorHandler.js';

const router = Router();

router.post('/register', asyncHandler(auth.registrar));
router.post('/login', asyncHandler(auth.login));
router.post('/google', asyncHandler(auth.loginGoogle));
router.post('/logout', auth.logout);
router.get('/me', exigirLogin, auth.me);

export default router;
