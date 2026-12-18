import { Router } from 'express';
import subscriptionSyncController from '../controllers/subscriptionSyncController.js';
import { authenticateToken, requireRole } from '../middlewares/auth.js';

const router = Router();

// Sincronización manual (solo admin)
router.post('/sync/:id', 
    authenticateToken, 
    requireRole(['super_admin']), 
    subscriptionSyncController.syncSubscription
);

router.post('/sync-all', 
    authenticateToken, 
    requireRole(['super_admin']), 
    subscriptionSyncController.syncAllSubscriptions
);

router.post('/check-expired', 
    authenticateToken, 
    requireRole(['super_admin']), 
    subscriptionSyncController.checkExpired
);

router.get('/mp-search', 
    authenticateToken, 
    requireRole(['super_admin']), 
    subscriptionSyncController.searchInMP
);

export default router;
