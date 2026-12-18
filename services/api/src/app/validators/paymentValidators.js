import { isValidUUID, createValidationError } from './baseValidator.js';

/**
 * Validar creación de pago por transferencia
 */
export const validateTransferPayment = (req, res, next) => {
    const { paymentType, referenceId, amount, currency } = req.body;
    const errors = [];

    if (!paymentType) {
        errors.push('Payment type is required');
    } else if (!['subscription', 'ad_creation'].includes(paymentType)) {
        errors.push('Payment type must be subscription or ad_creation');
    }

    if (!referenceId) {
        errors.push('Reference ID is required');
    } else if (!isValidUUID(referenceId)) {
        errors.push('Invalid reference ID format');
    }

    if (!amount || isNaN(amount) || amount <= 0) {
        errors.push('Amount must be a positive number');
    }

    if (currency && !['ARS', 'USD'].includes(currency)) {
        errors.push('Currency must be ARS or USD');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar subida de comprobante
 */
export const validateProofUpload = (req, res, next) => {
    const { proofFile } = req.body;
    const errors = [];

    if (!proofFile) {
        errors.push('Proof file is required');
    } else if (typeof proofFile !== 'string') {
        errors.push('Proof file must be base64 string');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar creación de pago de anuncio
 */
export const validateAdPayment = (req, res, next) => {
    const { adId, amount } = req.body;
    const errors = [];

    if (!adId) {
        errors.push('Ad ID is required');
    } else if (!isValidUUID(adId)) {
        errors.push('Invalid ad ID format');
    }

    if (!amount || isNaN(amount) || amount <= 0) {
        errors.push('Amount must be a positive number');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar rechazo de pago
 */
export const validatePaymentRejection = (req, res, next) => {
    const { reason } = req.body;
    const errors = [];

    if (!reason || typeof reason !== 'string' || reason.length < 10) {
        errors.push('Rejection reason must be at least 10 characters');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar creación de pago de plan MercadoPago (Preapproval)
 */
export const validatePlanPayment = (req, res, next) => {
    const { planId, subscriptionId, payerEmail } = req.body;
    const errors = [];

    if (!planId) {
        errors.push('Plan ID is required');
    } else if (!isValidUUID(planId)) {
        errors.push('Invalid plan ID format');
    }

    if (!subscriptionId) {
        errors.push('Subscription ID is required');
    } else if (!isValidUUID(subscriptionId)) {
        errors.push('Invalid subscription ID format');
    }

    if (!payerEmail) {
        errors.push('Payer email is required');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payerEmail)) {
        errors.push('Invalid email format');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar inicio de checkout
 */
export const validateCheckoutInitiation = (req, res, next) => {
    const { paymentType, referenceId, amount } = req.body;
    const errors = [];

    if (!paymentType || !['subscription', 'ad_creation'].includes(paymentType)) {
        errors.push('Valid payment type is required');
    }

    if (!referenceId || !isValidUUID(referenceId)) {
        errors.push('Valid reference ID is required');
    }

    if (!amount || isNaN(amount) || amount <= 0) {
        errors.push('Amount must be a positive number');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};
