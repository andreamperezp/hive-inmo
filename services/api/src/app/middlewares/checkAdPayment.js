import dbManager from '../../database/manager.js';
const { Payment } = dbManager.models;

/**
 * Verificar que el anuncio tenga pago aprobado
 */
export const requireAdPayment = async (req, res, next) => {
    try {
        const { adId } = req.body || req.params;

        if (!adId) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'Ad ID is required'
            });
        }

        // Buscar pago aprobado para el anuncio
        const payment = await Payment.findOne({
            where: {
                referenceId: adId,
                paymentType: 'ad_creation',
                status: 'approved'
            }
        });

        if (!payment) {
            return res.status(403).json({
                error: 'Forbidden',
                message: 'Ad payment required and must be approved'
            });
        }

        // Agregar pago al request
        req.adPayment = payment;
        next();
    } catch (error) {
        console.error('Ad payment check error:', error);
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Failed to verify ad payment'
        });
    }
};

/**
 * Verificar que el pago pertenezca al usuario
 */
export const verifyPaymentOwnership = async (req, res, next) => {
    try {
        const { paymentId } = req.params;
        const userId = req.user.userId;

        const payment = await Payment.findOne({
            where: {
                id: paymentId,
                userId
            }
        });

        if (!payment) {
            return res.status(404).json({
                error: 'Not Found',
                message: 'Payment not found or unauthorized'
            });
        }

        req.payment = payment;
        next();
    } catch (error) {
        console.error('Payment ownership check error:', error);
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Failed to verify payment ownership'
        });
    }
};
