import { Router } from 'express';
import internalController from '../controllers/internalController.js';
import { internalAuth } from '../middlewares/internalAuth.js';

const router = Router();

// ========== INTERNAL ROUTES (PROTECTED) ==========
router.post('/internal/payments/confirm', internalAuth, internalController.confirmPayment);

export default router;