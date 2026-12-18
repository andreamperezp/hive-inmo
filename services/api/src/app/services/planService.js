// services/planService.js
import dbManager from '../../database/manager.js';

const { User } = dbManager.models;

class PlanService {
    /**
     * Actualizar plan de usuario
     */
    async updateUserPlan(userId, newPlan) {
        const validPlans = ['GRATUITO', 'BASICO', 'FULL'];
        
        if (!validPlans.includes(newPlan)) {
            throw new Error('Invalid plan type');
        }
        
        const user = await User.findByPk(userId);
        if (!user) {
            throw new Error('User not found');
        }
        
        await user.update({ planActual: newPlan });
        
        return {
            userId,
            previousPlan: user.planActual,
            newPlan,
            updatedAt: new Date()
        };
    }
    
    /**
     * Obtener información del plan del usuario
     */
    async getUserPlanInfo(userId) {
        const user = await User.findByPk(userId, {
            attributes: ['id', 'planActual', 'email']
        });
        
        if (!user) {
            throw new Error('User not found');
        }
        
        return {
            userId: user.id,
            email: user.email,
            currentPlan: user.planActual,
            features: this._getPlanFeatures(user.planActual)
        };
    }
    
    /**
     * Obtener características del plan
     */
    _getPlanFeatures(plan) {
        const features = {
            GRATUITO: {
                messaging: 'limited',
                communities: false,
                events_participation: false,
                consultoria_bonificada: false,
                personal_info_access: false,
                posts: true,
                comments: true,
                reactions: true,
                anuncios: true
            },
            BASICO: {
                messaging: 'unlimited',
                communities: true,
                events_participation: true,
                consultoria_bonificada: false,
                personal_info_access: false,
                posts: true,
                comments: true,
                reactions: true,
                anuncios: true
            },
            FULL: {
                messaging: 'unlimited',
                communities: true,
                events_participation: true,
                consultoria_bonificada: true,
                personal_info_access: true,
                posts: true,
                comments: true,
                reactions: true,
                anuncios: true
            }
        };
        
        return features[plan] || features.GRATUITO;
    }
}

export default new PlanService();