import { Router } from 'express';
import debugController from '../controllers/debugController.js';

const router = Router();

/**
 * @route GET /debug/tokens
 * @desc Get latest verification tokens (development only)
 * @access Public
 */
router.get('/tokens', debugController.getLatestTokens);

/**
 * @route GET /debug/emails/:email
 * @desc Send all email templates to specified email (development only)
 * @access Public
 */
router.get('/emails/:email', debugController.getEmailPreview);

/**
 * @route POST /debug/emails
 * @desc Send all email templates to specified email (development only)
 * @access Public
 */
router.post('/emails', debugController.getEmailPreview);

export default router;