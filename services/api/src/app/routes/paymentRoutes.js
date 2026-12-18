import { Router } from 'express';
import paymentController from '../controllers/paymentController.js';
import { authenticateToken, requireRole } from '../middlewares/auth.js';
import { verifyPaymentOwnership } from '../middlewares/checkAdPayment.js';
import {
    validateTransferPayment,
    validateProofUpload,
    validateAdPayment,
    validatePaymentRejection
} from '../validators/paymentValidators.js';
import { validateUUIDParam } from '../validators/paramValidators.js';

const router = Router();

// ========== USER ROUTES ==========
router.post('/payments/transfer', authenticateToken, validateTransferPayment, paymentController.createTransferPayment);
router.post('/payments/:id/proof', authenticateToken, validateUUIDParam('id'), verifyPaymentOwnership, validateProofUpload, paymentController.uploadProof);
router.get('/payments/me', authenticateToken, paymentController.getMyPayments);

// ========== ADS INTEGRATION ==========
router.post('/payments/ads', authenticateToken, validateAdPayment, paymentController.createAdPayment);
router.get('/payments/ads/:adId', authenticateToken, validateUUIDParam('adId'), paymentController.getAdPaymentStatus);

// ========== ADS MICROSERVICE ENDPOINT ==========
router.post('/ads/payments/create', paymentController.createAdPaymentFromADS); // Sin auth para microservicio

// ========== MERCADOPAGO ==========
router.post('/payments/ads/create', authenticateToken, validateAdPayment, paymentController.createAdMPPayment);

// ========== WEBHOOK (NO AUTH) ==========
router.post('/payments/webhook', paymentController.processWebhook);
router.post('/webhooks/mercadopago', paymentController.processWebhook); // Alias para compatibilidad

// ========== ADMIN ROUTES ==========
router.get('/admin/payments/pending', authenticateToken, requireRole(['super_admin']), paymentController.getPendingPayments);
router.patch('/admin/payments/:id/approve', authenticateToken, requireRole(['super_admin']), validateUUIDParam('id'), paymentController.approvePayment);
router.patch('/admin/payments/:id/reject', authenticateToken, requireRole(['super_admin']), validateUUIDParam('id'), validatePaymentRejection, paymentController.rejectPayment);

export default router;
