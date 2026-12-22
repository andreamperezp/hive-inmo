import { getActiveSubscription, getPlanLevel } from '../utils/subscriptionHelper.js';
import { PAYMENTS_ENABLED } from '../config/features.js';

/**
 * Verificar que el usuario tenga suscripción activa
 */
export const requireSubscription = (minPlanKey = 'basic') => {
    return async (req, res, next) => {
        // Sin planes pagos no se exige suscripción.
        if (!PAYMENTS_ENABLED) return next();
        try {
            const userId = req.user.userId;

            // Obtener suscripción activa
            const subscription = await getActiveSubscription(userId);

            if (!subscription) {
                return res.status(403).json({
                    error: 'Forbidden',
                    message: 'Active subscription required'
                });
            }

            // Verificar nivel de plan
            const userLevel = await getPlanLevel(subscription.plan.key);
            const requiredLevel = await getPlanLevel(minPlanKey);

            if (userLevel < requiredLevel) {
                return res.status(403).json({
                    error: 'Forbidden',
                    message: `Plan ${minPlanKey} or higher required`,
                    currentPlan: subscription.plan.key
                });
            }

            // Agregar suscripción al request
            req.subscription = subscription;
            next();
        } catch (error) {
            console.error('Subscription check error:', error);
            return res.status(500).json({
                error: 'Internal Server Error',
                message: 'Failed to verify subscription'
            });
        }
    };
};

/**
 * Verificar feature específica del plan
 */
export const requireFeature = (featureName) => {
    return async (req, res, next) => {
        // Sin planes pagos no se exige suscripción.
        if (!PAYMENTS_ENABLED) return next();
        try {
            const userId = req.user.userId;

            const subscription = await getActiveSubscription(userId);

            if (!subscription) {
                return res.status(403).json({
                    error: 'Forbidden',
                    message: 'Active subscription required'
                });
            }

            const hasFeature = subscription.plan.features[featureName];

            if (!hasFeature) {
                return res.status(403).json({
                    error: 'Forbidden',
                    message: `Feature '${featureName}' not available in your plan`,
                    currentPlan: subscription.plan.key
                });
            }

            req.subscription = subscription;
            next();
        } catch (error) {
            console.error('Feature check error:', error);
            return res.status(500).json({
                error: 'Internal Server Error',
                message: 'Failed to verify feature'
            });
        }
    };
};

/**
 * Verificar límite de anuncios (opcional, para uso futuro)
 */
export const checkAdLimit = async (req, res, next) => {
    try {
        const userId = req.user.userId;

        const subscription = await getActiveSubscription(userId);

        if (!subscription) {
            return res.status(403).json({
                error: 'Forbidden',
                message: 'Active subscription required to create ads'
            });
        }

        const { maxAds } = subscription.plan.features;

        // Si es ilimitado, permitir
        if (maxAds === -1) {
            req.subscription = subscription;
            return next();
        }

        // Agregar info al request para que el servicio valide
        req.subscription = subscription;
        req.adLimit = maxAds;
        next();
    } catch (error) {
        console.error('Ad limit check error:', error);
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Failed to verify ad limit'
        });
    }
};
