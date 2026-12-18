import { createValidationError, isValidRole } from './baseValidator.js';

/**
 * Validar filtros para aprobación de usuarios
 */
export const validateUserApprovalFilters = (req, res, next) => {
    const { status, dateFrom, dateTo, search, email, role } = req.query;
    const errors = [];

    // Validar filtro de estado
    if (status && !['active', 'inactive'].includes(status)) {
        errors.push('Invalid status filter. Must be: active or inactive');
    }

    // Validar fechas
    if (dateFrom && isNaN(Date.parse(dateFrom))) {
        errors.push('Invalid dateFrom format. Use YYYY-MM-DD');
    }

    if (dateTo && isNaN(Date.parse(dateTo))) {
        errors.push('Invalid dateTo format. Use YYYY-MM-DD');
    }

    // Validar término de búsqueda
    if (search && (typeof search !== 'string' || search.length < 1 || search.length > 100)) {
        errors.push('Search term must be between 1 and 100 characters');
    }

    // Validar email
    if (email && (typeof email !== 'string' || email.length < 1 || email.length > 255)) {
        errors.push('Email filter must be between 1 and 255 characters');
    }

    // Validar rol
    if (role && !isValidRole(role)) {
        errors.push('Invalid role filter');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};