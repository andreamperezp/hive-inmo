// routes/planRoutes.js
import { Router } from 'express';
import planController from '../controllers/planController.js';
import { authenticateToken, requireRole } from '../middlewares/auth.js';

const router = Router();

// GET /plan/me - Obtener información del plan actual
router.get('/me', 
    authenticateToken, 
    planController.getMyPlan
);

// PATCH /plan/update - Actualizar plan (solo para testing/admin)
router.patch('/update', 
    authenticateToken,
    requireRole(['super_admin']), // Solo admins pueden cambiar planes
    planController.updatePlan
);

export default router;