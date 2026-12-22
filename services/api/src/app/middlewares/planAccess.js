// middlewares/planAccess.js
import dbManager from '../../database/manager.js';
import { PAYMENTS_ENABLED, UNLIMITED_PLAN_KEY } from '../config/features.js';

const { User, Role } = dbManager.models;

/**
 * Configuración de planes y funcionalidades
 */
const PLAN_FEATURES = {
    free: {
        messaging: false,           // Mensajería limitada
        communities: false,         // Sin acceso a comunidades
        events_participation: false, // Solo ver eventos
        consultoria_bonificada: false,
        personal_info_access: false
    },
    basic: {
        messaging: true,            // Mensajería ilimitada
        communities: true,          // Acceso a comunidades
        events_participation: true, // Participación gratuita
        consultoria_bonificada: false,
        personal_info_access: false
    },
    full: {
        messaging: true,
        communities: true,
        events_participation: true, // Gratis + descuentos
        consultoria_bonificada: true,
        personal_info_access: true  // Acceso a info personal
    }
};

/**
 * Obtener plan actual del usuario
 */
const getUserPlan = async (userId) => {
    // Sin planes pagos, todos tienen acceso completo.
    if (!PAYMENTS_ENABLED) return UNLIMITED_PLAN_KEY;

    const user = await User.findByPk(userId, {
        attributes: ['planActual']
    });

    return user?.planActual || 'free';
};

/**
 * Verificar si el usuario tiene acceso a una funcionalidad
 */
const hasFeatureAccess = (userPlan, feature) => {
    return PLAN_FEATURES[userPlan]?.[feature] || false;
};

/**
 * Middleware para verificar acceso a comunidades
 */
export const requireCommunityAccess = async (req, res, next) => {
    try {
        const userPlan = await getUserPlan(req.user.userId);

        if (!hasFeatureAccess(userPlan, 'communities')) {
            return res.status(403).json({
                error: 'Forbidden',
                message: 'Community access requires SOCIO or PARTNER plan',
                requiredPlan: 'basic',
                currentPlan: userPlan
            });
        }

        next();
    } catch (error) {
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Plan verification failed'
        });
    }
};

/**
 * Middleware para verificar acceso a información personal
 */
export const requirePersonalInfoAccess = async (req, res, next) => {
    try {
        const userPlan = await getUserPlan(req.user.userId);

        if (!hasFeatureAccess(userPlan, 'personal_info_access')) {
            return res.status(403).json({
                error: 'Forbidden',
                message: 'Personal info access requires PARTNER plan',
                requiredPlan: 'full',
                currentPlan: userPlan
            });
        }

        next();
    } catch (error) {
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Plan verification failed'
        });
    }
};

/**
 * Middleware para verificar acceso a consultoría bonificada
 */
export const requireConsultoriaAccess = async (req, res, next) => {
    try {
        const userPlan = await getUserPlan(req.user.userId);

        if (!hasFeatureAccess(userPlan, 'consultoria_bonificada')) {
            return res.status(403).json({
                error: 'Forbidden',
                message: 'Consultoria bonificada requires PARTNER plan',
                requiredPlan: 'full',
                currentPlan: userPlan
            });
        }

        next();
    } catch (error) {
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Plan verification failed'
        });
    }
};

/**
 * Middleware para verificar acceso a participación en eventos
 */
export const requireEventParticipation = async (req, res, next) => {
    try {
        const userPlan = await getUserPlan(req.user.userId);

        if (!hasFeatureAccess(userPlan, 'events_participation')) {
            return res.status(403).json({
                error: 'Forbidden',
                message: 'Event participation requires SOCIO or PARTNER plan',
                requiredPlan: 'basic',
                currentPlan: userPlan
            });
        }

        next();
    } catch (error) {
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Plan verification failed'
        });
    }
};

/**
 * Verificar límites de mensajería para plan gratuito
 */
export const checkMessagingLimits = async (req, res, next) => {
    try {
        const userPlan = await getUserPlan(req.user.userId);

        // Si tiene plan pago, no hay límites
        if (hasFeatureAccess(userPlan, 'messaging')) {
            return next();
        }

        // Para plan gratuito, implementar lógica de límites
        // Por ahora, bloquear mensajería ilimitada
        return res.status(403).json({
            error: 'Forbidden',
            message: 'Unlimited messaging requires SOCIO or PARTNER plan',
            requiredPlan: 'basic',
            currentPlan: userPlan
        });

    } catch (error) {
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Messaging limit check failed'
        });
    }
};

export { getUserPlan, hasFeatureAccess, PLAN_FEATURES };