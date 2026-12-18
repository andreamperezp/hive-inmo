import { isValidLength, createValidationError } from './baseValidator.js';

/**
 * Validar cambio de rol de administrador
 */
export const validateCommunityAdminRole = (req, res, next) => {
    const { role } = req.body || {};
    const validRoles = ['member', 'admin', 'moderator'];
    const errors = [];

    if (!role) {
        errors.push('Role is required');
    } else if (!validRoles.includes(role)) {
        errors.push(`Invalid role. Must be one of: ${validRoles.join(', ')}`);
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar acción sobre miembro de comunidad
 */
export const validateCommunityMemberAction = (req, res, next) => {
    const { reason } = req.body || {};
    const errors = [];

    if (reason && !isValidLength(reason, 1, 500)) {
        errors.push('Reason must be between 1 and 500 characters');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar moderación de post de comunidad
 */
export const validateCommunityPostModeration = (req, res, next) => {
    const { status, reason } = req.body || {};
    const validStatuses = ['approved', 'rejected'];
    const errors = [];

    if (!status) {
        errors.push('Status is required');
    } else if (!validStatuses.includes(status)) {
        errors.push(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
    }

    if (reason && !isValidLength(reason, 1, 500)) {
        errors.push('Reason must be between 1 and 500 characters');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar búsqueda de posts de comunidad
 */
export const validateCommunityPostSearch = (req, res, next) => {
    const { status, dateFrom, dateTo, search } = req.query;
    const validStatuses = ['approved', 'rejected', 'pending'];
    const errors = [];

    // Validar status si se proporciona
    if (status && !validStatuses.includes(status)) {
        errors.push(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
    }

    // Validar fechas si se proporcionan
    if (dateFrom && isNaN(Date.parse(dateFrom))) {
        errors.push('Invalid dateFrom format. Use YYYY-MM-DD');
    }

    if (dateTo && isNaN(Date.parse(dateTo))) {
        errors.push('Invalid dateTo format. Use YYYY-MM-DD');
    }

    // Validar que dateFrom no sea mayor que dateTo
    if (dateFrom && dateTo && new Date(dateFrom) > new Date(dateTo)) {
        errors.push('dateFrom cannot be greater than dateTo');
    }

    // Validar término de búsqueda si se proporciona
    if (search && !isValidLength(search, 1, 100)) {
        errors.push('Search term must be between 1 and 100 characters');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

