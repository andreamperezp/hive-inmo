import { isValidUUID, createValidationError } from './baseValidator.js';

/**
 * Tipos de reacción válidos
 */
const VALID_REACTION_TYPES = ['like', 'love', 'laugh', 'angry', 'sad'];

/**
 * Validar reacción
 */
export const validateReaction = (req, res, next) => {
    const { type } = req.body;
    const errors = [];

    if (!type) {
        errors.push('Reaction type is required');
    } else if (!VALID_REACTION_TYPES.includes(type)) {
        errors.push(`Invalid reaction type. Must be one of: ${VALID_REACTION_TYPES.join(', ')}`);
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar UUID del target
 */
export const validateTargetId = (req, res, next) => {
    const { id } = req.params;

    if (!id || !isValidUUID(id)) {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'Invalid ID format'
        });
    }

    next();
};