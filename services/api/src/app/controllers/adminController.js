import adminService from '../services/adminService.js';
import subscriptionService from '../services/subscriptionService.js';
import { asyncHandler } from '../utils/errorHandler.js';

class AdminController {
    /**
     * GET /admin/users - Listar usuarios con filtros
     */
    getAllUsers = asyncHandler(async (req, res) => {
        const { page = 1, limit = 10, role, status, emailVerified, search } = req.query;
        
        const filters = {};
        if (role) filters.role = role;
        if (status) filters.status = status;
        if (emailVerified) filters.emailVerified = emailVerified;
        if (search) filters.search = search;

        const result = await adminService.getAllUsers(page, limit, filters);
        res.status(200).json(result);
    });

    /**
     * GET /admin/users/:id - Obtener detalles de usuario
     */
    getUserDetails = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const user = await adminService.getUserDetails(id);
        res.status(200).json(user);
    });

    /**
     * PATCH /admin/users/:id/status - Activar/Desactivar usuario
     */
    toggleUserStatus = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const { isActive } = req.body;
        const adminId = req.user.userId;

        const result = await adminService.toggleUserStatus(id, isActive, adminId);
        res.status(200).json(result);
    });

    /**
     * DELETE /admin/users/:id - Eliminar usuario (soft delete)
     */
    deleteUser = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const adminId = req.user.userId;
        const result = await adminService.deleteUser(id, adminId);
        res.status(200).json(result);
    });

    /**
     * PATCH /admin/users/:id/role - Cambiar rol de usuario
     */
    changeUserRole = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const { roleKey } = req.body;
        const adminId = req.user.userId;

        const result = await adminService.changeUserRole(id, roleKey, adminId);
        res.status(200).json(result);
    });

    /**
     * PATCH /admin/users/:id/plan - Cambiar plan de usuario
     */
    changeUserPlan = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const { planActual } = req.body;
        const adminId = req.user.userId;

        const result = await adminService.changeUserPlan(id, planActual, adminId);
        res.status(200).json(result);
    });

    /**
     * PATCH /admin/users/:id - Editar cualquier campo de perfil
     */
    updateUserProfile = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const updateData = req.body;
        const adminId = req.user.userId;

        const result = await adminService.updateUserProfile(id, updateData, adminId);
        res.status(200).json(result);
    });

    /**
     * POST /admin/users/:id/logout - Forzar cierre de sesiones
     */
    forceLogout = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const adminId = req.user.userId;

        const result = await adminService.forceLogout(id, adminId);
        res.status(200).json(result);
    });

    /**
     * POST /admin/users/:id/block - Bloquear usuario temporalmente
     */
    blockUserTemporarily = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const { days, reason } = req.body;
        const adminId = req.user.userId;

        if (!days || days < 1 || days > 365) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'Days must be between 1 and 365'
            });
        }

        const result = await adminService.blockUserTemporarily(id, days, adminId, reason);
        res.status(200).json(result);
    });

    /**
     * POST /admin/posts/:id/moderate - Moderar post (editar/ocultar/eliminar)
     */
    moderatePost = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const { action, content, reason } = req.body;
        const adminId = req.user.userId;

        const result = await adminService.moderatePost(id, adminId, { action, content, reason });
        res.status(200).json(result);
    });

    /**
     * POST /admin/users/:id/warning - Enviar advertencia a usuario
     */
    sendWarningNotification = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const { type, content, img_moderation } = req.body;
        const adminId = req.user.userId;

        const result = await adminService.sendWarningNotification(id, adminId, {
            type,
            content,
            img_moderation
        });
        
        res.status(200).json({
            message: 'Warning notification sent successfully',
            ...result
        });
    });

    /**
     * GET /admin/users/approval - Listar usuarios con filtros avanzados
     */
    getAllUsersForApproval = asyncHandler(async (req, res) => {
        const { page = 1, limit = 10, status, dateFrom, dateTo, search, email, role, plan } = req.query;
        
        const filters = {};
        if (status) filters.status = status;
        if (dateFrom) filters.dateFrom = dateFrom;
        if (dateTo) filters.dateTo = dateTo;
        if (search) filters.search = search;
        if (email) filters.email = email;
        if (role) filters.role = role;
        if (plan) filters.plan = plan;

        const result = await adminService.getAllUsersForApproval(page, limit, filters);
        res.status(200).json(result);
    });

    /**
     * GET /admin/posts/approval - Listar posts para aprobación
     */
    getAllPostsForApproval = asyncHandler(async (req, res) => {
        const { page = 1, limit = 10, status, dateFrom, dateTo, search } = req.query;
        
        const filters = {};
        if (status) filters.status = status;
        if (dateFrom) filters.dateFrom = dateFrom;
        if (dateTo) filters.dateTo = dateTo;
        if (search) filters.search = search;

        const result = await adminService.getAllPostsForApproval(page, limit, filters);
        res.status(200).json(result);
    });

    /**
     * PATCH /admin/posts/:id/approval - Cambiar estado de aprobación
     */
    updatePostApproval = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const { status, reason } = req.body;
        const adminId = req.user.userId;

        const result = await adminService.updatePostApproval(id, status, reason, adminId);
        res.status(200).json(result);
    });

    /**
     * GET /admin/users/stats - Estadísticas de usuarios
     */
    getUserStats = asyncHandler(async (req, res) => {
        const stats = await adminService.getUserStats();
        res.status(200).json(stats);
    });

    // ===== GESTIÓN DE PUBLICACIONES =====

    /**
     * GET /admin/posts - Listar todas las publicaciones
     */
    getAllPosts = asyncHandler(async (req, res) => {
        const { page = 1, limit = 10, visibility, hasMedia, authorRole, search } = req.query;
        
        const filters = {};
        if (visibility) filters.visibility = visibility;
        if (hasMedia) filters.hasMedia = hasMedia;
        if (authorRole) filters.authorRole = authorRole;
        if (search) filters.search = search;

        const result = await adminService.getAllPosts(page, limit, filters);
        res.status(200).json(result);
    });

    /**
     * GET /admin/posts/:id - Obtener detalles de publicación
     */
    getPostDetails = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const post = await adminService.getPostDetails(id);
        res.status(200).json(post);
    });

    /**
     * DELETE /admin/posts/:id - Eliminar publicación
     */
    deletePost = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const { reason } = req.body || {};
        const adminId = req.user.userId;
        
        const result = await adminService.deletePost(id, adminId, reason);
        res.status(200).json(result);
    });

    /**
     * GET /admin/posts/stats - Estadísticas de contenido
     */
    getContentStats = asyncHandler(async (req, res) => {
        const stats = await adminService.getContentStats();
        res.status(200).json(stats);
    });

    /**
     * GET /admin/moderation/history - Historial de moderación
     */
    getModerationHistory = asyncHandler(async (req, res) => {
        const { page = 1, limit = 10, targetType, action } = req.query;
        
        const filters = {};
        if (targetType) filters.targetType = targetType;
        if (action) filters.action = action;

        const result = await adminService.getModerationHistory(page, limit, filters);
        res.status(200).json(result);
    });

    // ===== DASHBOARD Y REPORTES =====

    /**
     * GET /admin/dashboard - Métricas del dashboard principal
     */
    getDashboard = asyncHandler(async (req, res) => {
        const metrics = await adminService.getDashboardMetrics();
        res.status(200).json(metrics);
    });

    /**
     * GET /admin/reports/activity - Reporte de actividad del sistema
     */
    getActivityReport = asyncHandler(async (req, res) => {
        const { period = '7d' } = req.query;
        const report = await adminService.getActivityReport(period);
        res.status(200).json(report);
    });

    /**
     * GET /admin/export/:type - Exportar datos en CSV
     */
    exportData = asyncHandler(async (req, res) => {
        const { type } = req.params;
        const { format = 'csv' } = req.query;
        const filters = req.query;
        
        const exportData = await adminService.exportData(type, format, filters);
        
        if (format === 'csv') {
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename="${exportData.filename}"`);
            res.status(200).send(exportData.content);
        } else {
            res.status(200).json(exportData);
        }
    });

    // ===== GESTIÓN DE PLANES =====

    /**
     * PATCH /admin/users/:id/verify-email - Verificar email manualmente
     */
    verifyUserEmail = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const adminId = req.user.userId;

        const result = await adminService.verifyUserEmail(id, adminId);
        res.status(200).json(result);
    });

    /**
     * POST /admin/plans - Crear nuevo plan de suscripción
     */
    createPlan = asyncHandler(async (req, res) => {
        const plan = await subscriptionService.createPlan(req.body);
        res.status(201).json(plan);
    });
}

export default new AdminController();