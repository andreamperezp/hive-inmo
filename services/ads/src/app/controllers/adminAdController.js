import adSimpleService from '../services/adSimpleService.js';
import adminService from '../services/adminService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { formatAdsListResponse, formatAdResponse, formatDashboardResponse } from '../utils/responseFormatter.js';

class AdminAdController {
    /**
     * Listar todos los anuncios (ADMIN)
     * GET /api/v1/admin/:adminId
     */
    getAllAds = asyncHandler(async (req, res) => {
        const { page, limit, dateFrom, dateTo, status, paymentStatus } = req.query;

        const filters = { dateFrom, dateTo, status, paymentStatus };
        const pagination = (page !== undefined || limit !== undefined) ? { page, limit } : null;

        // Sin clientId = todos los anuncios
        const result = await adSimpleService.getAds(null, filters, pagination);

        res.status(200).json(formatAdsListResponse(result));
    });



    /**
     * Actualizar estado de pago (ADMIN)
     * PATCH /api/v1/admin/:adminId/ads/:id/payment
     */
    updatePaymentStatus = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const { paymentStatus } = req.body;

        if (!paymentStatus || !['pending', 'paid', 'failed'].includes(paymentStatus)) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'Valid paymentStatus is required (pending, paid, failed)'
            });
        }

        const ad = await adSimpleService.getAdById(id);
        await ad.update({ paymentStatus });
        const updatedAd = await ad.reload();

        res.status(200).json({
            message: 'Payment status updated successfully',
            ad: formatAdResponse(updatedAd)
        });
    });

    /**
     * Dashboard de estadísticas (ADMIN)
     * GET /api/v1/admin/:adminId/dashboard
     */
    getDashboard = asyncHandler(async (req, res) => {
        const dashboard = await adminService.getDashboard();
        res.status(200).json(formatDashboardResponse(dashboard));
    });

    /**
     * Eliminar anuncio (ADMIN)
     * DELETE /api/v1/admin/:adminId/ads/:id
     */
    deleteAd = asyncHandler(async (req, res) => {
        const { id } = req.params;

        // Sin clientId = admin puede eliminar cualquier anuncio
        const result = await adSimpleService.deleteAd(id);

        res.status(200).json({
            message: 'Anuncio eliminado por administrador',
            ...result
        });
    });

    /**
     * Pausar anuncio (ADMIN)
     * PATCH /api/v1/admin/ads/:id/pause
     */
    pauseAd = asyncHandler(async (req, res) => {
        const { id } = req.params;

        const ad = await adSimpleService.getAdById(id);
        await ad.update({ isPaused: true });
        const updatedAd = await ad.reload();

        res.status(200).json({
            message: 'Anuncio pausado por administrador',
            ad: formatAdResponse(updatedAd)
        });
    });

    /**
     * Ver ocupación detallada por posición (ADMIN)
     * GET /api/v1/admin/ads/occupancy/:position
     */
    getOccupancyDetails = asyncHandler(async (req, res) => {
        const { position } = req.params;
        const { date } = req.query;
        const occupancyDetails = await adminService.getOccupancyDetails(position, date);
        res.status(200).json(occupancyDetails);
    });

    /**
     * Ver todos los paquetes activos (ADMIN)
     * GET /api/v1/admin/ads/packages
     */
    getActivePackages = asyncHandler(async (req, res) => {
        const packagesData = await adminService.getActivePackages();
        res.status(200).json(packagesData);
    });

    /**
     * Resetear slots del día y regenerar con anuncios pagados (SUPER ADMIN)
     * POST /api/v1/admin/:adminId/slots/reset-daily
     */
    resetDailySlots = asyncHandler(async (req, res) => {
        const { date } = req.body;
        const result = await adminService.resetDailySlots(date);
        res.status(200).json(result);
    });


}

export default new AdminAdController();