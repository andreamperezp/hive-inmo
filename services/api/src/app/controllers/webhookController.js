import paymentService from '../services/paymentService.js';
import { asyncHandler } from '../utils/errorHandler.js';

class WebhookController {
    /**
     * POST /webhooks/mercadopago - Webhook de MercadoPago
     */
    mercadoPagoWebhook = asyncHandler(async (req, res) => {
        console.log('🔔 [WEBHOOK] Recibido:', JSON.stringify(req.body, null, 2));

        try {
            const result = await paymentService.processWebhook(req.body);
            res.status(200).json(result);
        } catch (error) {
            console.error('❌ [WEBHOOK] Error:', error.message);
            
            // Manejar errores de negocio como éxito
            if (error.message === 'Subscription already active' || 
                error.message === 'Ad payment already confirmed' ||
                error.message === 'Payment not found') {
                return res.status(200).json({ 
                    message: 'Webhook processed',
                    details: error.message 
                });
            }
            
            res.status(200).json({ message: 'Webhook received' });
        }
    });

    /**
     * GET /webhooks/check-preapproval/:preapprovalId - Verificar estado de preapproval manualmente
     */
    checkPreapproval = asyncHandler(async (req, res) => {
        const { preapprovalId } = req.params;
        console.log('🔍 [CHECK-PREAPPROVAL] Verificando:', preapprovalId);

        try {
            const result = await paymentService.processPreapprovalWebhook(preapprovalId);
            res.status(200).json(result);
        } catch (error) {
            console.error('❌ [CHECK-PREAPPROVAL] Error:', error.message);
            res.status(500).json({ error: error.message });
        }
    });
}

export default new WebhookController();