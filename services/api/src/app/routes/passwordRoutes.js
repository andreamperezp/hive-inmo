import { Router } from 'express';
import passwordController from '../controllers/passwordController.js';
import { validateForgotPassword, validateResetPassword } from '../validators/passwordValidators.js';

const router = Router();

/**
 * @route POST /auth/password/forgot
 * @desc Send password reset email
 * @access Public
 */
router.post('/forgot', validateForgotPassword, passwordController.forgotPassword);

/**
 * @route POST /auth/password/reset
 * @desc Reset password with token
 * @access Public
 */
router.post('/reset', validateResetPassword, passwordController.resetPassword);

export default router;