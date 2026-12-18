import { isValidLength, isValidUUID, createValidationError } from './baseValidator.js';

/**
 * Validar compartir post
 */
export const validateSharePost = (req, res, next) => {
    const { content, visibility = 'public' } = req.body || {};
    const errors = [];

    // Validar comentario opcional
    if (content && !isValidLength(content, 1, 1000)) {
        errors.push('content must be between 1 and 1000 characters');
    }

    // Validar visibilidad
    const validVisibilities = ['public', 'private', 'connections'];
    if (!validVisibilities.includes(visibility)) {
        errors.push(`Invalid visibility. Must be one of: ${validVisibilities.join(', ')}`);
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar actualización de share
 */
export const validateShareUpdate = (req, res, next) => {
    const { content, visibility } = req.body || {};
    const errors = [];

    // Al menos un campo debe estar presente
    if (content === undefined && visibility === undefined) {
        errors.push('At least one field (content or visibility) must be provided');
    }

    // Validar comentario si se proporciona
    if (content !== undefined) {
        if (content !== null && !isValidLength(content, 1, 1000)) {
            errors.push('content must be between 1 and 1000 characters');
        }
    }

    // Validar visibilidad si se proporciona
    if (visibility !== undefined) {
        const validVisibilities = ['public', 'private', 'connections'];
        if (!validVisibilities.includes(visibility)) {
            errors.push(`Invalid visibility. Must be one of: ${validVisibilities.join(', ')}`);
        }
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar parámetro UUID de post
 */
export const validatePostId = (req, res, next) => {
    const { id } = req.params;

    if (!id || !isValidUUID(id)) {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'Invalid post ID format'
        });
    }

    next();
};

/**
 * Validar parámetro UUID de share
 */
export const validateShareId = (req, res, next) => {
    const { id } = req.params;

    if (!id || !isValidUUID(id)) {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'Invalid share ID format'
        });
    }

    next();
};

/**
 * Validar parámetro UUID de usuario
 */
export const validateUserId = (req, res, next) => {
    const { id } = req.params;

    if (!id || !isValidUUID(id)) {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'Invalid user ID format'
        });
    }

    next();
};