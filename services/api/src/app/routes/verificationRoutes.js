import { Router } from 'express';
import verificationController from '../controllers/verificationController.js';

const router = Router();

/**
 * @route POST /auth/verify-email
 * @desc Verify email with token
 * @access Public
 */
router.post('/verify-email', verificationController.verifyEmail);

export default router;