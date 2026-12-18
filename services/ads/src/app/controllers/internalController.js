import adSimpleService from '../services/adSimpleService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

class InternalController {
    /**
     * Confirmar pago de anuncio desde MercadoPago - POST /internal/payments/confirm
     */
    confirmPayment = asyncHandler(async (req, res) => {
        const paymentData = req.body;
        
        const result = await adSimpleService.confirmAdPayment(paymentData);
        
        res.status(200).json(result);
    });
}

export default new InternalController();