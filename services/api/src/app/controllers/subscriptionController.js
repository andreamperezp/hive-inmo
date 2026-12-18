import subscriptionService from '../services/subscriptionService.js';
import { asyncHandler } from '../utils/errorHandler.js';

class SubscriptionController {
    /**
     * Crear suscripción - POST /subscriptions
     */
    createSubscription = asyncHandler(async (req, res) => {
        const { planId } = req.body;
        const userId = req.user.userId;

        const result = await subscriptionService.createSubscription(userId, planId);

        res.status(201).json(result);
    });

    /**
     * Obtener suscripción activa - GET /subscriptions/me
     */
    getMySubscription = asyncHandler(async (req, res) => {
        const userId = req.user.userId;

        const subscription = await subscriptionService.getActiveSubscription(userId);

        if (!subscription) {
            return res.status(404).json({
                error: 'Not Found',
                message: 'No active subscription found'
            });
        }

        res.status(200).json(subscription);
    });

    /**
     * Obtener historial de suscripciones - GET /subscriptions/me/history
     */
    getMyHistory = asyncHandler(async (req, res) => {
        const userId = req.user.userId;
        const { page = 1, limit = 10 } = req.query;

        const result = await subscriptionService.getSubscriptionHistory(userId, page, limit);

        res.status(200).json(result);
    });

    /**
     * Upgrade de suscripción - POST /subscriptions/me/upgrade
     */
    upgradeSubscription = asyncHandler(async (req, res) => {
        const { planId } = req.body;
        const userId = req.user.userId;

        const result = await subscriptionService.upgradeSubscription(userId, planId);

        res.status(200).json(result);
    });

    /**
     * Cancelar auto-renovación - PATCH /subscriptions/me/cancel
     */
    cancelAutoRenew = asyncHandler(async (req, res) => {
        const userId = req.user.userId;

        const result = await subscriptionService.cancelSubscription(userId);

        res.status(200).json(result);
    });

    /**
     * Listar planes activos - GET /plans
     */
    getActivePlans = asyncHandler(async (req, res) => {
        const plans = await subscriptionService.getActivePlans();

        res.status(200).json(plans);
    });

    /**
     * Obtener detalle de plan - GET /plans/:id
     */
    getPlanById = asyncHandler(async (req, res) => {
        const { id } = req.params;

        const plan = await subscriptionService.getPlanById(id);

        res.status(200).json(plan);
    });

    // ========== ADMIN METHODS ==========

    /**
     * Crear plan - POST /admin/plans
     */
    createPlan = asyncHandler(async (req, res) => {
        const planData = req.body;

        const plan = await subscriptionService.createPlan(planData);

        res.status(201).json(plan);
    });

    /**
     * Listar todos los planes - GET /admin/plans
     */
    getAllPlans = asyncHandler(async (req, res) => {
        const { includeInactive } = req.query;

        const plans = await subscriptionService.getAllPlans(includeInactive === 'true');

        res.status(200).json(plans);
    });

    /**
     * Actualizar plan - PATCH /admin/plans/:id
     */
    updatePlan = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const updateData = req.body;

        const plan = await subscriptionService.updatePlan(id, updateData);

        res.status(200).json(plan);
    });

    /**
     * Desactivar plan - DELETE /admin/plans/:id
     */
    deactivatePlan = asyncHandler(async (req, res) => {
        const { id } = req.params;

        const result = await subscriptionService.deactivatePlan(id);

        res.status(200).json(result);
    });

    /**
     * Obtener historial de suscripciones de usuario - GET /admin/subscriptions/:userId/history
     */
    getUserHistory = asyncHandler(async (req, res) => {
        const { userId } = req.params;
        const { page = 1, limit = 10 } = req.query;

        const result = await subscriptionService.getSubscriptionHistory(userId, page, limit);

        res.status(200).json(result);
    });
}

export default new SubscriptionController();
