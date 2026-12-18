import pricingService from '../services/pricingService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { formatPricingResponse, formatPositionsResponse } from '../utils/responseFormatter.js';

class PricingController {
    /**
     * Calcular precio de anuncio dinámico (múltiples posiciones)
     * POST /api/v1/pricing/calculate
     */
    calculatePrice = asyncHandler(async (req, res) => {
        const pricing = await pricingService.calculateMultiplePositions(req.body);

        res.status(200).json({
            message: 'Precio calculado exitosamente',
            pricing: formatPricingResponse(pricing)
        });
    });

    /**
     * Obtener precios por posición
     * GET /api/v1/pricing/positions
     */
    getPositionPrices = asyncHandler(async (req, res) => {
        const prices = await pricingService.getPricesByPosition();

        res.status(200).json({
            message: 'Precios por posición',
            prices: formatPricingResponse(prices)
        });
    });

    /**
     * Obtener todas las posiciones con precios (solo super admin)
     * GET /api/v1/pricing/admin/positions
     */
    getAdminPositions = asyncHandler(async (req, res) => {
        const positions = await pricingService.getAllPositionsWithPrices();

        res.status(200).json({
            message: 'Posiciones con precios (admin)',
            positions: formatPositionsResponse(positions)
        });
    });

    /**
     * Actualizar precio base de una posición (solo super admin)
     * PATCH /api/v1/pricing/admin/positions/:position/price
     */
    updatePositionPrice = asyncHandler(async (req, res) => {
        const position = parseInt(req.params.position);
        const { basePrice } = req.body;

        const result = await pricingService.updatePositionPrice(position, basePrice);

        res.status(200).json({
            message: 'Precio actualizado exitosamente',
            update: result
        });
    });
}

export default new PricingController();