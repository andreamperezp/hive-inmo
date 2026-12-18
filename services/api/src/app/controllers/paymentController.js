import paymentService from '../services/paymentService.js';
import checkoutService from '../services/checkoutService.js';
import { asyncHandler } from '../utils/errorHandler.js';

class PaymentController {
    /**
     * Crear pago por transferencia - POST /payments/transfer
     */
    createTransferPayment = asyncHandler(async (req, res) => {
        const { paymentType, referenceId, amount, currency } = req.body;
        const userId = req.user.userId;

        const result = await paymentService.createTransferPayment(
            userId,
            paymentType,
            referenceId,
            amount,
            currency
        );

        res.status(201).json(result);
    });

    /**
     * Subir comprobante de pago - POST /payments/:id/proof
     */
    uploadProof = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const { proofFile } = req.body;
        const userId = req.user.userId;

        const result = await paymentService.uploadProof(id, userId, proofFile);

        res.status(200).json(result);
    });

    /**
     * Obtener historial de pagos - GET /payments/me
     */
    getMyPayments = asyncHandler(async (req, res) => {
        const userId = req.user.userId;
        const { page = 1, limit = 10 } = req.query;

        const result = await paymentService.getUserPayments(userId, page, limit);

        res.status(200).json(result);
    });

    /**
     * Crear pago para anuncio - POST /payments/ads
     */
    createAdPayment = asyncHandler(async (req, res) => {
        const { adId, amount, adData } = req.body;
        const userId = req.user.userId;

        const result = await paymentService.createAdPayment(userId, adId, amount, adData);

        res.status(201).json(result);
    });

    /**
     * Obtener estado de pago de anuncio - GET /payments/ads/:adId
     */
    getAdPaymentStatus = asyncHandler(async (req, res) => {
        const { adId } = req.params;

        const result = await paymentService.getAdPaymentStatus(adId);

        res.status(200).json(result);
    });



    /**
     * Crear preferencia MercadoPago para anuncio - POST /payments/ads/create
     */
    createAdMPPayment = asyncHandler(async (req, res) => {
        const { adId, amount, adData } = req.body;
        const userId = req.user.userId;

        const result = await paymentService.createAdPreference(userId, adId, amount, adData);

        res.status(201).json(result);
    });

    /**
     * Endpoint para microservicio ADS - POST /ads/payments/create
     */
    createAdPaymentFromADS = asyncHandler(async (req, res) => {
        const { adId, clientId, title, totalPrice, currency, duration } = req.body;

        // Crear preferencia MercadoPago para el anuncio
        const result = await paymentService.createAdPreference(clientId, adId, totalPrice, {
            title,
            duration,
            currency
        });

        // Formatear respuesta como espera el microservicio ADS
        const response = {
            paymentId: result.externalReference,
            mercadoPago: {
                preferenceId: result.preferenceId,
                initPoint: result.initPoint,
                sandboxInitPoint: result.initPoint // Mismo para desarrollo
            }
        };

        res.status(201).json(response);
    });

    /**
     * Webhook de MercadoPago - POST /payments/webhook
     */
    processWebhook = asyncHandler(async (req, res) => {
        const payload = req.body;
        
        console.log('🔔 [WEBHOOK] MercadoPago notificación recibida:', {
            timestamp: new Date().toISOString(),
            headers: req.headers,
            payload: JSON.stringify(payload, null, 2)
        });

        // Intentar con el nuevo sistema primero
        try {
            console.log('🔄 [WEBHOOK] Procesando con paymentService...');
            const result = await paymentService.processWebhook(payload);
            console.log('✅ [WEBHOOK] Procesado exitosamente:', result);
            
            res.status(200).json(result);
        } catch (error) {
            console.log('⚠️ [WEBHOOK] Error en paymentService:', error.message);
            
            // Fallback al sistema anterior
            try {
                console.log('🔄 [WEBHOOK] Intentando con checkoutService...');
                const checkoutService = await import('../services/checkoutService.js');
                const result = await checkoutService.default.processWebhook(payload);
                console.log('✅ [WEBHOOK] Fallback exitoso:', result);
                
                res.status(200).json(result);
            } catch (fallbackError) {
                if (error.message === 'Ad payment not found') {
                    console.log('ℹ️ [WEBHOOK] Anuncio antiguo ignorado, respondiendo OK');
                    return res.status(200).json({ message: 'Old ad payment ignored' });
                }
                console.log('❌ [WEBHOOK] Error en fallback:', fallbackError.message);
                throw fallbackError;
            }
        }
    });

    // ========== ADMIN METHODS ==========

    /**
     * Listar pagos pendientes - GET /admin/payments/pending
     */
    getPendingPayments = asyncHandler(async (req, res) => {
        const { page = 1, limit = 10 } = req.query;

        const result = await paymentService.getPendingPayments(page, limit);

        res.status(200).json(result);
    });

    /**
     * Aprobar pago - PATCH /admin/payments/:id/approve
     */
    approvePayment = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const adminId = req.user.userId;

        const result = await paymentService.approvePayment(id, adminId);

        res.status(200).json(result);
    });

    /**
     * Rechazar pago - PATCH /admin/payments/:id/reject
     */
    rejectPayment = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const { reason } = req.body;
        const adminId = req.user.userId;

        const result = await paymentService.rejectPayment(id, adminId, reason);

        res.status(200).json(result);
    });
}

export default new PaymentController();
