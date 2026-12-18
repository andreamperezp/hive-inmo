import { isValidUUID, isValidLength, createValidationError } from './baseValidator.js';

/**
 * Validate contact request creation - POST /contacts/requests
 */
export const validateContactRequest = (req, res, next) => {
    const { message } = req.body;
    const errors = [];

    // Message validation (optional)
    if (message && !isValidLength(message, 1, 500)) {
        errors.push('Message must be between 1 and 500 characters');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validate contact request status update - PATCH /contacts/requests/:id
 */
export const validateContactRequestStatus = (req, res, next) => {
    const { status } = req.body;
    const validStatuses = ['accepted', 'rejected'];
    const errors = [];

    if (!status) {
        errors.push('Status is required');
    } else if (!validStatuses.includes(status)) {
        errors.push(`Status must be one of: ${validStatuses.join(', ')}`);
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validate contact request query parameters - GET /contacts/requests
 */
export const validateContactRequestQuery = (req, res, next) => {
    const { status, type } = req.query;
    const validStatuses = ['pending', 'accepted', 'rejected'];
    const validTypes = ['received', 'sent'];
    const errors = [];

    // Status filter validation (optional)
    if (status && !validStatuses.includes(status)) {
        errors.push(`Status must be one of: ${validStatuses.join(', ')}`);
    }

    // Type filter validation (optional)
    if (type && !validTypes.includes(type)) {
        errors.push(`Type must be one of: ${validTypes.join(', ')}`);
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

// Alias para compatibilidad con tests
export const validateContactRequestUpdate = validateContactRequestStatus;