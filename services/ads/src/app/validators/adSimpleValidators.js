/**
 * Validaciones para el sistema simplificado de anuncios
 */

export const validateCreateAd = (req, res, next) => {
    const { title, assetFile, position, contractDays, dailyMinutes } = req.body;
    const errors = [];

    // Título obligatorio
    if (!title || typeof title !== 'string' || title.trim().length === 0) {
        errors.push('Title is required');
    } else if (title.length > 255) {
        errors.push('Title must be less than 255 characters');
    }

    // Asset obligatorio
    if (!assetFile || typeof assetFile !== 'string') {
        errors.push('Asset file is required (base64 string)');
    }

    // Posición obligatoria (solo una)
    if (!position || !Number.isInteger(position)) {
        errors.push('Position is required and must be an integer');
    } else if (![1, 2, 3, 4].includes(position)) {
        errors.push('Position must be 1, 2, 3, or 4');
    }

    // Días de contrato
    if (!contractDays || !Number.isInteger(contractDays) || contractDays < 1) {
        errors.push('Contract days must be at least 1');
    }

    // Minutos diarios (opcional, pero si se especifica debe ser válido)
    if (dailyMinutes) {
        const validMinutes = [80, 160, 240, 320, 400];
        if (!validMinutes.includes(dailyMinutes)) {
            errors.push('Daily minutes must be one of: 80, 160, 240, 320, 400');
        }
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

export const validateUpdateAd = (req, res, next) => {
    const { title, clickUrl } = req.body;
    const errors = [];

    // Título (opcional en update)
    if (title && (typeof title !== 'string' || title.length > 255)) {
        errors.push('Title must be a string with less than 255 characters');
    }

    // Click URL (opcional)
    if (clickUrl && typeof clickUrl !== 'string') {
        errors.push('Click URL must be a string');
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

export const validateUUID = (req, res, next) => {
    const { id } = req.params;
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    
    if (!uuidRegex.test(id)) {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'Invalid ID format'
        });
    }
    
    next();
};

export const validatePagination = (req, res, next) => {
    let { page = 1, limit = 10 } = req.query;
    
    page = parseInt(page);
    limit = parseInt(limit);
    
    if (isNaN(page) || page < 1) {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'Page must be a positive integer'
        });
    }
    
    if (isNaN(limit) || limit < 1 || limit > 100) {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'Limit must be between 1 and 100'
        });
    }
    
    req.pagination = { page, limit };
    next();
};