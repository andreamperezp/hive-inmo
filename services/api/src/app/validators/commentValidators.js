import { isValidLength, createValidationError } from './baseValidator.js';

export const validateCreateComment = (req, res, next) => {
    const { content } = req.body;
    const errors = [];

    if (!content) errors.push('Content is required');
    if (content && !isValidLength(content, 1, 1000)) {
        errors.push('Content must be between 1 and 1000 characters');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }
    next();
};

export const validateUpdateComment = (req, res, next) => {
    const { content } = req.body;
    const errors = [];

    if (!content) errors.push('Content is required');
    if (content && !isValidLength(content, 1, 1000)) {
        errors.push('Content must be between 1 and 1000 characters');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }
    next();
};

export const validateCreateReply = (req, res, next) => {
    const { content } = req.body;
    const errors = [];

    if (!content) errors.push('Content is required');
    if (content && !isValidLength(content, 1, 1000)) {
        errors.push('Content must be between 1 and 1000 characters');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }
    next();
};

export const validateUpdateReply = (req, res, next) => {
    const { content } = req.body;
    const errors = [];

    if (!content) errors.push('Content is required');
    if (content && !isValidLength(content, 1, 1000)) {
        errors.push('Content must be between 1 and 1000 characters');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }
    next();
};