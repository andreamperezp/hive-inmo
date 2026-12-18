import { isValidUUID, createValidationError } from './baseValidator.js';

/**
 * Validate UUID parameter
 */
export const validateUUIDParam = (paramName = 'id') => {
    return (req, res, next) => {
        const id = req.params[paramName];
        
        if (!id) {
            return res.status(400).json({
                error: 'Bad Request',
                message: `${paramName} parameter is required`
            });
        }

        if (!isValidUUID(id)) {
            return res.status(400).json({
                error: 'Bad Request',
                message: `Invalid ${paramName} format`
            });
        }

        next();
    };
};

/**
 * Validate pagination parameters
 */
export const validatePagination = (req, res, next) => {
    let { page = 1, limit = 10 } = req.query;
    const errors = [];

    // Convert to numbers
    page = parseInt(page);
    limit = parseInt(limit);

    // Validate page
    if (isNaN(page) || page < 1) {
        errors.push('Page must be a positive integer');
    }

    // Validate limit
    if (isNaN(limit) || limit < 1 || limit > 100) {
        errors.push('Limit must be between 1 and 100');
    }

    if (errors.length > 0) {
        return res.status(400).json(createValidationError(errors));
    }

    // Add to request for use in controllers
    req.pagination = {
        page,
        limit,
        offset: (page - 1) * limit
    };

    next();
};