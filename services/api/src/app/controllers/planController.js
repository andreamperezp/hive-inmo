// controllers/planController.js
import planService from '../services/planService.js';
import { asyncHandler } from '../utils/errorHandler.js';

class PlanController {
    /**
     * Obtener información del plan actual del usuario
     * GET /api/v1/plan/me
     */
    getMyPlan = asyncHandler(async (req, res) => {
        const planInfo = await planService.getUserPlanInfo(req.user.userId);
        
        res.status(200).json(planInfo);
    });
    
    /**
     * Actualizar plan de usuario (solo para testing/admin)
     * PATCH /api/v1/plan/update
     */
    updatePlan = asyncHandler(async (req, res) => {
        const { newPlan } = req.body;
        const userId = req.user.userId;
        
        if (!newPlan) {
            return res.status(422).json({
                error: 'Validation Error',
                message: 'New plan is required'
            });
        }
        
        const result = await planService.updateUserPlan(userId, newPlan);
        
        res.status(200).json({
            message: 'Plan updated successfully',
            ...result
        });
    });
}

export default new PlanController();