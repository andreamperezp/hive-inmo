import { isValidLength, createValidationError } from './baseValidator.js';

export const validateCreatePost = (req, res, next) => {
    const { content, visibility, mediaFile, communityId } = req.body;
    const errors = [];

    // Either content or mediaFile is required
    if (!content && !mediaFile) {
        errors.push('Either content or media file is required');
    }
    if (content && !isValidLength(content, 1, 5000)) {
        errors.push('Content must be between 1 and 5000 characters');
    }
    if (visibility && !['public', 'private', 'connections'].includes(visibility)) {
        errors.push('Invalid visibility value');
    }
    if (communityId && typeof communityId !== 'string') {
        errors.push('Community ID must be a valid UUID string');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }
    next();
};

export const validateUpdatePost = (req, res, next) => {
    const { content, visibility, removeMedia, mediaFile, communityId } = req.body;
    const errors = [];

    // If removing content and media, and no new media provided, error
    if (!content && removeMedia && !mediaFile) {
        errors.push('Cannot remove both content and media');
    }
    if (content && !isValidLength(content, 1, 5000)) {
        errors.push('Content must be between 1 and 5000 characters');
    }
    if (visibility && !['public', 'private', 'connections'].includes(visibility)) {
        errors.push('Invalid visibility value');
    }
    if (removeMedia !== undefined && typeof removeMedia !== 'boolean') {
        errors.push('removeMedia must be a boolean value');
    }
    if (communityId !== undefined && communityId !== null && typeof communityId !== 'string') {
        errors.push('Community ID must be a valid UUID string or null');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }
    next();
};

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

export const validateReaction = (req, res, next) => {
    const { type } = req.body;
    const errors = [];

    if (type && !['like', 'love', 'laugh', 'angry', 'sad'].includes(type)) {
        errors.push('Invalid reaction type');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }
    next();
};