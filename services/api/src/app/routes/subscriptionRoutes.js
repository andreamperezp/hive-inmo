import { Router } from 'express';
import subscriptionController from '../controllers/subscriptionController.js';
import { authenticateToken, requireRole } from '../middlewares/auth.js';
import { validateSubscriptionCreation, validatePlanCreation, validatePlanUpdate } from '../validators/subscriptionValidators.js';
import { validateUUIDParam } from '../validators/paramValidators.js';

const router = Router();

// ========== PUBLIC ROUTES ==========
router.get('/plans', subscriptionController.getActivePlans);

// ========== USER ROUTES ==========
router.post('/subscriptions', authenticateToken, validateSubscriptionCreation, subscriptionController.createSubscription);
router.get('/subscriptions/me', authenticateToken, subscriptionController.getMySubscription);
router.get('/subscriptions/active', authenticateToken, subscriptionController.getMySubscription);
router.get('/subscriptions/me/history', authenticateToken, subscriptionController.getMyHistory);
router.post('/subscriptions/me/upgrade', authenticateToken, validateSubscriptionCreation, subscriptionController.upgradeSubscription);
router.patch('/subscriptions/me/cancel', authenticateToken, subscriptionController.cancelAutoRenew);

// ========== ADMIN ROUTES ==========
router.post('/admin/plans', authenticateToken, requireRole(['super_admin']), validatePlanCreation, subscriptionController.createPlan);
router.get('/admin/plans', authenticateToken, requireRole(['super_admin']), subscriptionController.getAllPlans);
router.patch('/admin/plans/:id', authenticateToken, requireRole(['super_admin']), validateUUIDParam('id'), validatePlanUpdate, subscriptionController.updatePlan);
router.delete('/admin/plans/:id', authenticateToken, requireRole(['super_admin']), validateUUIDParam('id'), subscriptionController.deactivatePlan);
router.get('/admin/subscriptions/:userId/history', authenticateToken, requireRole(['super_admin']), validateUUIDParam('userId'), subscriptionController.getUserHistory);

export default router;
