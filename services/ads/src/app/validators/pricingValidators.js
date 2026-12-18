/**
 * Validaciones para cálculo de precios dinámico
 */

export const validatePriceCalculation = (req, res, next) => {
    const { positions, dailyMinutes, contractDays } = req.body;
    const errors = [];

    // Validar array de posiciones
    if (!positions || !Array.isArray(positions) || positions.length === 0) {
        errors.push('Positions array is required and cannot be empty');
    } else {
        // Validar cada posición (puede ser número o objeto)
        positions.forEach((pos, index) => {
            const position = typeof pos === 'number' ? pos : pos.position;
            
            // Validar position
            if (!Number.isInteger(position)) {
                errors.push(`Position ${index + 1} must be an integer`);
            } else if (![1, 2, 3, 4].includes(position)) {
                errors.push(`Position ${index + 1} must be 1, 2, 3, or 4`);
            }
        });
    }

    // Validar dailyMinutes (puede venir en el body principal o en cada posición)
    const minutes = dailyMinutes || (positions[0] && positions[0].dailyMinutes);
    if (!Number.isInteger(minutes)) {
        errors.push('Daily minutes must be an integer');
    } else {
        const validMinutes = [80, 160, 240, 320, 400];
        if (!validMinutes.includes(minutes)) {
            errors.push('Daily minutes must be one of: 80, 160, 240, 320, 400');
        }
    }
    
    // Validar contractDays (puede venir en el body principal o en cada posición)
    const days = contractDays || (positions[0] && positions[0].contractDays);
    if (!Number.isInteger(days) || days < 1) {
        errors.push('Contract days must be at least 1');
    }

    if (errors.length > 0) {
        return res.status(422).json({
            error: 'Validation Error',
            message: 'Invalid input data',
            details: errors
        });
    }

    next();
};

/**
 * Validar actualización de precio base (solo super admin)
 */
export const validatePriceUpdate = (req, res, next) => {
    const position = parseInt(req.params.position);
    const { basePrice } = req.body;
    const errors = [];

    // Validar posición en parámetros
    if (!position || ![1, 2, 3, 4].includes(position)) {
        errors.push('Position must be 1, 2, 3, or 4');
    }

    // Validar precio base
    if (basePrice === undefined || basePrice === null) {
        errors.push('Base price is required');
    } else if (!Number.isFinite(basePrice)) {
        errors.push('Base price must be a valid number');
    } else if (basePrice <= 0) {
        errors.push('Base price must be greater than 0');
    } else if (basePrice > 1000) {
        errors.push('Base price cannot exceed');
    }

    if (errors.length > 0) {
        return res.status(422).json({
            error: 'Validation Error',
            message: 'Invalid input data',
            details: errors
        });
    }

    next();
};

/**
 * Validar filtro de estado
 */
export const validateStatusFilter = (req, res, next) => {
    const { status } = req.query;
    
    if (status) {
        const validStatuses = ['pending', 'active', 'cancelled', 'inactive'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                error: 'Bad Request',
                message: `Invalid status filter. Must be one of: ${validStatuses.join(', ')}`
            });
        }
    }
    
    next();
};

export default {
    validatePriceCalculation,
    validatePriceUpdate,
    validateStatusFilter
};