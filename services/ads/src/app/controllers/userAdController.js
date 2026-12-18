import adSimpleService from '../services/adSimpleService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { formatAdsListResponse, formatAdResponse, formatCreditsResponse, formatStatsResponse, formatAvailabilityResponse } from '../utils/responseFormatter.js';
import { validateCreateAdData, validateAvailabilityParams, validateClientId, validateUUID } from '../utils/validators.js';

class UserAdController {
    /**
     * Crear anuncio
     * POST /api/v1/user/ads
     */
    createAd = asyncHandler(async (req, res) => {
        const { clientId } = req.body;
        
        const errors = validateCreateAdData(req.body);
        if (errors.length > 0) {
            return res.status(400).json({
                error: 'Bad Request',
                message: errors.join(', ')
            });
        }

        const ad = await adSimpleService.createAd(clientId, req.body);

        // Recargar anuncio para obtener todos los campos
        await ad.reload();
        
        // Calcular estado dinámico
        const adData = ad.get({ plain: true });
        adData.dynamicStatus = adSimpleService.calculateDynamicStatus(ad);

        // Crear preferencia de pago automáticamente
        const paymentData = await adSimpleService.createPaymentPreference(ad);

        res.status(201).json({
            ad: formatAdResponse(adData),
            payment: paymentData
        });
    });

    /**
     * Listar mis anuncios
     * GET /api/v1/user/ads?clientId=xxx&page=1&limit=10 (paginación opcional)
     */
    getMyAds = asyncHandler(async (req, res) => {
        const { clientId, page, limit, date, status, paymentStatus } = req.query;
        
        if (!clientId) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'clientId is required as query parameter'
            });
        }

        const filters = { date, status, paymentStatus };
        const pagination = (page || limit) ? { page, limit } : null;

        const result = await adSimpleService.getAds(clientId, filters, pagination);
        res.status(200).json(formatAdsListResponse(result));
    });

    /**
     * Obtener anuncio por ID
     * GET /api/v1/user/ads/:id
     */
    getAdById = asyncHandler(async (req, res) => {
        const { clientId } = req.body; // Viene del middleware de auth
        const { id } = req.params;

        // Validar formato UUID
        validateUUID(id, 'adId');

        const ad = await adSimpleService.getAdById(id, clientId);

        res.status(200).json({ ad: formatAdResponse(ad) });
    });

    /**
     * Actualizar anuncio
     * PUT /api/v1/user/ads/:id
     */
    updateAd = asyncHandler(async (req, res) => {
        const { clientId } = req.body; // Viene del middleware de auth
        const { id } = req.params;
        const { title, assetFile, clickUrl } = req.body;

        // Validar formato UUID
        validateUUID(id, 'adId');

        const ad = await adSimpleService.updateAd(id, clientId, { title, assetFile, clickUrl });

        res.status(200).json({
            message: 'Anuncio actualizado exitosamente',
            ad: formatAdResponse(ad)
        });
    });



    /**
     * Cancelar anuncio
     * DELETE /api/v1/user/ads/:id?clientId=xxx
     */
    deleteAd = asyncHandler(async (req, res) => {
        const { clientId } = req.query;
        const { id } = req.params;
        
        if (!clientId) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'clientId is required as query parameter'
            });
        }

        // Validar formato UUID
        validateUUID(id, 'adId');

        const result = await adSimpleService.deleteAd(id, clientId);

        res.status(200).json({
            message: 'Anuncio cancelado exitosamente',
            ...result
        });
    });

    /**
     * Obtener créditos disponibles
     * GET /api/v1/user/ads/credits
     */
    getCredits = asyncHandler(async (req, res) => {
        const { clientId } = req.query;

        if (!clientId) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'clientId is required as query parameter'
            });
        }

        const credits = await adSimpleService.getClientCredits(clientId);
        res.status(200).json(formatCreditsResponse(credits));
    });

    /**
     * Estadísticas del anuncio
     * GET /api/v1/user/ads/:id/stats
     */
    getAdStats = asyncHandler(async (req, res) => {
        const { clientId } = req.body; // Viene del middleware de auth
        const { id } = req.params;

        // Validar formato UUID
        validateUUID(id, 'adId');

        const stats = await adSimpleService.getAdStats(id, clientId);
        res.status(200).json(formatStatsResponse(stats));
    });

    /**
     * Obtener disponibilidad de fechas
     * GET /api/v1/user/ads/availability
     */
    getDateAvailability = asyncHandler(async (req, res) => {
        const { position, dailyMinutes = 80, startDate, endDate } = req.query;
        
        const errors = validateAvailabilityParams({ position, dailyMinutes, startDate, endDate });
        if (errors.length > 0) {
            return res.status(400).json({
                error: 'Bad Request',
                message: errors.join(', ')
            });
        }

        const availability = await adSimpleService.getDateAvailability(
            parseInt(position),
            parseInt(dailyMinutes),
            startDate,
            endDate
        );

        res.status(200).json(
            formatAvailabilityResponse(
                parseInt(position),
                parseInt(dailyMinutes),
                { startDate, endDate },
                availability
            )
        );
    });
}

export default new UserAdController();