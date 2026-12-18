import { Router } from 'express';
import webhookController from '../controllers/webhookController.js';

const router = Router();

// Webhook de MercadoPago (sin autenticación)
router.post('/mercadopago', webhookController.mercadoPagoWebhook);

// Verificar preapproval manualmente (desarrollo)
router.get('/check-preapproval/:preapprovalId', webhookController.checkPreapproval);

export default router;