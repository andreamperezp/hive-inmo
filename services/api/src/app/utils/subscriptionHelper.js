import dbManager from '../../database/manager.js';
const { SubscriptionPlan, UserSubscription } = dbManager.models;
import { Op } from 'sequelize';

/**
 * Obtener nivel de plan dinámicamente
 */
export const getPlanLevel = async (planKey) => {
    // Cachear niveles en memoria
    if (!global.planLevels) {
        const plans = await SubscriptionPlan.findAll({
            attributes: ['key', 'priority'],
            where: { isActive: true }
        });
        
        global.planLevels = plans.reduce((acc, plan) => {
            acc[plan.key] = plan.priority || 0;
            return acc;
        }, {});
    }
    
    return global.planLevels[planKey] || 0;
};

/**
 * Limpiar cache de niveles (cuando se actualiza un plan)
 */
export const clearPlanLevelsCache = () => {
    delete global.planLevels;
};

/**
 * Obtener suscripción activa de usuario
 */
export const getActiveSubscription = async (userId) => {
    return await UserSubscription.findOne({
        where: { 
            userId, 
            status: 'active',
            endDate: { [Op.gte]: new Date() }
        },
        include: [{ 
            model: SubscriptionPlan, 
            as: 'plan',
            where: { isActive: true }
        }]
    });
};

/**
 * Verificar si usuario puede crear anuncio según su plan
 */
export const canCreateAd = async (userId) => {
    const subscription = await getActiveSubscription(userId);
    
    if (!subscription) {
        return { allowed: false, reason: 'No active subscription' };
    }
    
    const { maxAds } = subscription.plan.features;
    
    // Ilimitado
    if (maxAds === -1) {
        return { allowed: true, remaining: -1 };
    }
    
    // Contar anuncios activos (esto se integrará con microservicio ADS)
    // Por ahora retornamos true, la validación real será en ADS
    return { 
        allowed: true, 
        maxAds,
        subscription: subscription.plan.key
    };
};

/**
 * Obtener features del plan activo
 */
export const getUserPlanFeatures = async (userId) => {
    const subscription = await getActiveSubscription(userId);
    
    if (!subscription) {
        return null;
    }
    
    return {
        planKey: subscription.plan.key,
        planName: subscription.plan.name,
        features: subscription.plan.features,
        endDate: subscription.endDate
    };
};
