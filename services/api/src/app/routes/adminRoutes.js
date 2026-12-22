import { Router } from 'express';
import adminController from '../controllers/adminController.js';
import { authenticateToken, requireRole } from '../middlewares/auth.js';
import { validatePagination } from '../validators/paramValidators.js';
import { 
    validateAdminUUIDParam, 
    validateUserStatusChange, 
    validateRoleChange,
    validatePlanChange,
    validateUserFilters,
    validatePostFilters,
    validatePostDeletion,
    validateActivityPeriod,
    validateExportType,
    validateAdminProfileUpdate,
    validatePostModeration,
    validatePlanCreation
} from '../validators/adminValidators.js';
import { validateWarningNotification } from '../validators/warningValidators.js';
import { validateApprovalFilters, validateApprovalStatusChange } from '../validators/approvalValidators.js';
import { validateUserApprovalFilters } from '../validators/userApprovalValidators.js';

import accountReviewService from '../services/accountReviewService.js';

const router = Router();

// Middleware obligatorio: solo super_admin puede acceder
router.use(authenticateToken);
router.use(requireRole(['super_admin']));

// ===== Etapa 2: aprobación de cuentas =====
router.get('/accounts/review', async (req, res, next) => {
    try {
        const { status, page, limit, search } = req.query;
        res.status(200).json(await accountReviewService.list({ status, page, limit, search }));
    } catch (error) {
        if (error.message === 'Invalid status filter') return res.status(422).json({ error: 'Validation Error', message: error.message });
        next(error);
    }
});

router.patch('/accounts/:id/review', validateAdminUUIDParam, async (req, res, next) => {
    try {
        const { decision, reason } = req.body || {};
        const item = await accountReviewService.review(req.params.id, decision, req.user.userId, reason);
        res.status(200).json({ data: item });
    } catch (error) {
        if (error.message === 'Invalid decision') return res.status(422).json({ error: 'Validation Error', message: error.message });
        if (error.message === 'User not found') return res.status(404).json({ error: 'Not Found', message: error.message });
        next(error);
    }
});

// Rutas de gestión de usuarios
router.get('/users', 
    validatePagination, 
    validateUserFilters, 
    adminController.getAllUsers
);

router.get('/users/stats', 
    adminController.getUserStats
);

// Ruta de aprobación de usuarios (ANTES de /users/:id)
router.get('/users/approval', 
    validateUserApprovalFilters, 
    adminController.getAllUsersForApproval
);

router.get('/users/:id', 
    validateAdminUUIDParam, 
    adminController.getUserDetails
);

router.patch('/users/:id/status', 
    validateAdminUUIDParam, 
    validateUserStatusChange, 
    adminController.toggleUserStatus
);

router.delete('/users/:id', 
    validateAdminUUIDParam, 
    adminController.deleteUser
);

router.patch('/users/:id/role', 
    validateAdminUUIDParam, 
    validateRoleChange, 
    adminController.changeUserRole
);

router.patch('/users/:id/plan', 
    validateAdminUUIDParam, 
    validatePlanChange, 
    adminController.changeUserPlan
);

router.patch('/users/:id', 
    validateAdminUUIDParam, 
    validateAdminProfileUpdate, 
    adminController.updateUserProfile
);

router.patch('/users/:id/verify-email', 
    validateAdminUUIDParam, 
    adminController.verifyUserEmail
);

router.post('/users/:id/logout', 
    validateAdminUUIDParam, 
    adminController.forceLogout
);

router.post('/users/:id/warning', 
    validateAdminUUIDParam, 
    validateWarningNotification, 
    adminController.sendWarningNotification
);

// Rutas de gestión de publicaciones
router.get('/posts', 
    validatePagination, 
    validatePostFilters, 
    adminController.getAllPosts
);

router.get('/posts/stats', 
    adminController.getContentStats
);

// Rutas de aprobación de posts (ANTES de /posts/:id)
router.get('/posts/approval', 
    validateApprovalFilters, 
    adminController.getAllPostsForApproval
);

router.get('/posts/:id', 
    validateAdminUUIDParam, 
    adminController.getPostDetails
);

router.delete('/posts/:id', 
    validateAdminUUIDParam, 
    validatePostDeletion, 
    adminController.deletePost
);

router.post('/posts/:id/moderate', 
    validateAdminUUIDParam, 
    validatePostModeration, 
    adminController.moderatePost
);

router.patch('/posts/:id/approval', 
    validateAdminUUIDParam, 
    validateApprovalStatusChange, 
    adminController.updatePostApproval
);

// Rutas de historial de moderación
router.get('/moderation/history', 
    validatePagination, 
    adminController.getModerationHistory
);

// Rutas de dashboard y reportes
router.get('/dashboard', 
    adminController.getDashboard
);

router.get('/reports/activity', 
    validateActivityPeriod, 
    adminController.getActivityReport
);

router.get('/export/:type', 
    validateExportType, 
    adminController.exportData
);

// Rutas de gestión de planes
router.post('/plans', 
    validatePlanCreation, 
    adminController.createPlan
);

export default router;