import { isValidLength, createValidationError } from './baseValidator.js';

/**
 * Validar parámetros de búsqueda general
 */
export const validateGlobalSearch = (req, res, next) => {
    const { q: query } = req.query;
    const errors = [];

    // Validar que existe el parámetro de búsqueda
    if (!query) {
        errors.push('Search query is required');
    } else if (!isValidLength(query, 1, 100)) {
        errors.push('Search query must be between 1 and 100 characters');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validar parámetros de búsqueda de sugerencias
 */
export const validateSearchSuggestions = (req, res, next) => {
    const { q: query } = req.query;
    const errors = [];

    // Para sugerencias, permitir desde 1 carácter
    if (query && !isValidLength(query, 1, 100)) {
        errors.push('Search query must be between 1 and 100 characters');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};