import { asyncHandler } from '../utils/errorHandler.js';
import subscriptionSyncService from '../services/subscriptionSyncService.js';
import paymentService from '../services/paymentService.js';

class SubscriptionSyncController {
    /**
     * Sincronizar suscripción específica
     * POST /api/v1/subscriptions/sync/:id
     */
    syncSubscription = asyncHandler(async (req, res) => {
        const { id } = req.params;
        
        const result = await subscriptionSyncService.syncSubscriptionStatus(id);
        
        res.status(200).json({
            message: 'Subscription synced',
            result
        });
    });

    /**
     * Sincronizar todas las suscripciones activas
     * POST /api/v1/subscriptions/sync-all
     */
    syncAllSubscriptions = asyncHandler(async (req, res) => {
        const results = await subscriptionSyncService.syncAllActiveSubscriptions();
        
        res.status(200).json({
            message: 'All subscriptions synced',
            results
        });
    });

    /**
     * Verificar suscripciones vencidas
     * POST /api/v1/subscriptions/check-expired
     */
    checkExpired = asyncHandler(async (req, res) => {
        const results = await subscriptionSyncService.checkExpiredSubscriptions();
        
        res.status(200).json({
            message: 'Expired subscriptions checked',
            results
        });
    });

    /**
     * Buscar suscripciones en MercadoPago
     * GET /api/v1/subscriptions/mp-search
     */
    searchInMP = asyncHandler(async (req, res) => {
        const { payerId, payerEmail, status } = req.query;
        
        const results = await paymentService.searchSubscriptionsInMP({
            payerId,
            payerEmail,
            status
        });
        
        res.status(200).json(results);
    });
}

export default new SubscriptionSyncController();
