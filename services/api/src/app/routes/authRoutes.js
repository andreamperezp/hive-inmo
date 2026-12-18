import { Router } from 'express';
import authController from '../controllers/authController.js';
import tokenController from '../controllers/tokenController.js';
import { validateUserRegistration, validateUserLogin, validateGoogleAuth, validateResendVerification } from '../validators/index.js';
import { authenticateToken } from '../middlewares/auth.js';
import passwordRoutes from './passwordRoutes.js';
import verificationRoutes from './verificationRoutes.js';

const router = Router();

/**
 * @route POST /auth/register
 * @desc Register a new user
 * @access Public
 */
router.post('/register', validateUserRegistration, authController.register);

/**
 * @route POST /auth/login
 * @desc Login user
 * @access Public
 */
router.post('/login', validateUserLogin, authController.login);

/**
 * @route POST /auth/logout
 * @desc Logout user
 * @access Private
 */
router.post('/logout', authenticateToken, authController.logout);

/**
 * @route POST /auth/google
 * @desc Google authentication
 * @access Public
 */
router.post('/google', validateGoogleAuth, authController.googleAuth);

/**
 * @route POST /auth/resend-verification
 * @desc Resend verification email
 * @access Public
 */
router.post('/resend-verification', validateResendVerification, authController.resendVerification);

// Password routes
router.use('/password', passwordRoutes);

// Verification routes
router.use('/', verificationRoutes);

/**
 * @route GET /auth/verify
 * @desc Verify access token and return user info
 * @access Private
 */
router.get('/verify', authenticateToken, tokenController.verify);

/**
 * @route POST /auth/refresh
 * @desc Refresh access token using refresh token
 * @access Public
 */
router.post('/refresh', tokenController.refresh);

export default router;