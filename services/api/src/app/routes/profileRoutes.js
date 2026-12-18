import { Router } from 'express';
import profileController from '../controllers/profileController.js';
import { authenticateToken } from '../middlewares/auth.js';
import { validateUpdateProfile, validateChangePassword, validateChangeEmail, validateEmailChangeToken, validateUserId } from '../validators/profileValidators.js';

const router = Router();

// Get own profile
router.get('/me', authenticateToken, profileController.getMyProfile);

// Get user statistics
router.get('/me/stats', authenticateToken, profileController.getUserStats);

// Update own profile
router.put('/me', authenticateToken, validateUpdateProfile, profileController.updateProfile);

// Change avatar
router.put('/me/avatar', authenticateToken, profileController.changeAvatar);

// Change banner
router.put('/me/banner', authenticateToken, profileController.changeBanner);

// Change password
router.patch('/me/password', authenticateToken, validateChangePassword, profileController.changePassword);

// Request email change
router.patch('/me/email', authenticateToken, validateChangeEmail, profileController.requestEmailChange);

// Verify email change
router.get('/me/email/verify/:token', validateEmailChangeToken, profileController.verifyEmailChange);

export default router;