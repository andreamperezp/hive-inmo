import { isValidLength, createValidationError } from './baseValidator.js';

/**
 * Validar envío de advertencia a usuario - Endpoint POST /admin/users/:id/warning
 */
export const validateWarningNotification = (req, res, next) => {
    const { type, content, img_moderation } = req.body;
    const errors = [];

    // Tipo de advertencia (requerido)
    if (!type) {
        errors.push('Warning type is required');
    } else if (!isValidLength(type, 1, 100)) {
        errors.push('Warning type must be between 1 and 100 characters');
    }

    // Contenido de la advertencia (requerido)
    if (!content) {
        errors.push('Warning content is required');
    } else if (!isValidLength(content, 1, 1000)) {
        errors.push('Warning content must be between 1 and 1000 characters');
    }

    // Imagen de moderación (opcional, base64)
    if (img_moderation && typeof img_moderation !== 'string') {
        errors.push('Moderation image must be base64 string');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};