import { Router } from 'express';
import metricsController from '../controllers/metricsController.js';
import { authenticateToken, requireRole } from '../middlewares/auth.js';

const router = Router();

// Métricas de rendimiento (solo super_admin)
router.get('/performance', 
    authenticateToken, 
    requireRole(['super_admin']), 
    metricsController.getPerformanceMetrics
);

// Tendencias temporales (solo super_admin)
router.get('/trends', 
    authenticateToken, 
    requireRole(['super_admin']), 
    metricsController.getTrends
);

// Health check (público para monitoreo)
router.get('/health', metricsController.getHealthMetrics);

export default router;