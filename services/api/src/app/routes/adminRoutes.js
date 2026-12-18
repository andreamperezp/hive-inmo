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

const router = Router();

// Middleware obligatorio: solo super_admin puede acceder
router.use(authenticateToken);
router.use(requireRole(['super_admin']));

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