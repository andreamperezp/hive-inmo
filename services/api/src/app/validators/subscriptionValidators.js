import { isValidLength, isValidUUID, createValidationError } from './baseValidator.js';

/**
 * Validar creación de suscripción (con Preapproval)
 */
export const validateSubscriptionCreation = (req, res, next) => {
    const { planId, payerEmail } = req.body;
    const errors = [];

    if (!planId) {
        errors.push('Plan ID is required');
    } else if (!isValidUUID(planId)) {
        errors.push('Invalid plan ID format');
    }

    // payerEmail es opcional (se obtiene del usuario autenticado si no se proporciona)
    if (payerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payerEmail)) {
        errors.push('Invalid email format');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar creación de plan (admin)
 */
export const validatePlanCreation = (req, res, next) => {
    const { name, key, price, currency, durationDays, priority, features } = req.body;
    const errors = [];

    // Campos requeridos
    if (!name) {
        errors.push('Name is required');
    } else if (!isValidLength(name, 1, 100)) {
        errors.push('Name must be between 1 and 100 characters');
    }

    if (!key) {
        errors.push('Key is required');
    } else if (!isValidLength(key, 1, 50)) {
        errors.push('Key must be between 1 and 50 characters');
    }

    if (price === undefined || price === null) {
        errors.push('Price is required');
    } else {
        const priceNum = parseFloat(price);
        if (isNaN(priceNum) || priceNum < 0) {
            errors.push('Price must be a positive number');
        }
    }

    if (!durationDays) {
        errors.push('Duration days is required');
    } else {
        const daysNum = parseInt(durationDays);
        if (isNaN(daysNum) || daysNum < 1) {
            errors.push('Duration days must be a positive integer');
        }
    }

    // Campos opcionales
    if (currency && !['ARS', 'USD'].includes(currency)) {
        errors.push('Currency must be ARS or USD');
    }

    if (priority !== undefined) {
        const priorityNum = parseInt(priority);
        if (isNaN(priorityNum)) {
            errors.push('Priority must be a number');
        }
    }

    if (features && typeof features !== 'object') {
        errors.push('Features must be an object');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar actualización de plan (admin)
 */
export const validatePlanUpdate = (req, res, next) => {
    const { name, price, previousPrice, durationDays, priority, features } = req.body;
    const errors = [];

    // Validar name si se proporciona
    if (name !== undefined && !isValidLength(name, 1, 100)) {
        errors.push('Name must be between 1 and 100 characters');
    }

    // Validar price si se proporciona
    if (price !== undefined) {
        const priceNum = parseFloat(price);
        if (isNaN(priceNum) || priceNum < 0) {
            errors.push('Price must be a positive number');
        }
    }

    // Validar previousPrice si se proporciona
    if (previousPrice !== undefined && previousPrice !== null) {
        const prevPriceNum = parseFloat(previousPrice);
        if (isNaN(prevPriceNum) || prevPriceNum < 0) {
            errors.push('Previous price must be a positive number');
        }
        
        // Validar que previousPrice no sea menor al price actual
        const currentPrice = price !== undefined ? parseFloat(price) : null;
        if (currentPrice && prevPriceNum < currentPrice) {
            errors.push('Previous price cannot be lower than current price');
        }
    }

    // Validar durationDays si se proporciona
    if (durationDays !== undefined) {
        const daysNum = parseInt(durationDays);
        if (isNaN(daysNum) || daysNum < 1) {
            errors.push('Duration days must be a positive integer');
        }
    }

    // Validar priority si se proporciona
    if (priority !== undefined) {
        const priorityNum = parseInt(priority);
        if (isNaN(priorityNum)) {
            errors.push('Priority must be a number');
        }
    }

    // Validar features si se proporciona
    if (features !== undefined) {
        if (typeof features !== 'object' || features === null) {
            errors.push('Features must be an object');
        } else {
            // Validar estructura de cada feature
            for (const [key, value] of Object.entries(features)) {
                if (typeof value === 'object' && value !== null) {
                    // Formato nuevo: { enabled: boolean, text: string }
                    if (value.enabled !== undefined && typeof value.enabled !== 'boolean') {
                        errors.push(`Feature ${key}.enabled must be a boolean`);
                    }
                    if (value.text !== undefined && typeof value.text !== 'string') {
                        errors.push(`Feature ${key}.text must be a string`);
                    }
                    if (value.text && !isValidLength(value.text, 1, 200)) {
                        errors.push(`Feature ${key}.text must be between 1 and 200 characters`);
                    }
                }
                // Formato anterior (boolean) y otros tipos se procesan automáticamente
            }
        }
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};