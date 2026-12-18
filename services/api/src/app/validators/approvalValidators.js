import { isValidLength, createValidationError } from './baseValidator.js';

/**
 * Validar filtros de posts para aprobación
 */
export const validateApprovalFilters = (req, res, next) => {
    const { status, dateFrom, dateTo, search } = req.query;
    const errors = [];

    // Validar estado
    if (status && !['approved', 'rejected'].includes(status)) {
        errors.push('Status must be approved or rejected');
    }

    // Validar fechas
    if (dateFrom && isNaN(Date.parse(dateFrom))) {
        errors.push('Invalid dateFrom format');
    }

    if (dateTo && isNaN(Date.parse(dateTo))) {
        errors.push('Invalid dateTo format');
    }

    // Validar búsqueda (ahora incluye email)
    if (search && !isValidLength(search, 1, 100)) {
        errors.push('Search must be between 1 and 100 characters');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar cambio de estado de aprobación
 */
export const validateApprovalStatusChange = (req, res, next) => {
    const { status, reason } = req.body;
    const errors = [];

    if (!status) {
        errors.push('Status is required');
    } else if (!['approved', 'rejected'].includes(status)) {
        errors.push('Status must be approved or rejected');
    }

    if (reason && !isValidLength(reason, 1, 500)) {
        errors.push('Reason must be between 1 and 500 characters');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};