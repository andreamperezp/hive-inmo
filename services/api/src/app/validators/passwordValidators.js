import { isValidEmail, isValidPassword, createValidationError } from './baseValidator.js';

/**
 * Validate forgot password request
 * @param {import('express').Request} req 
 * @param {import('express').Response} res 
 * @param {import('express').NextFunction} next 
 */
export const validateForgotPassword = (req, res, next) => {
    const { email } = req.body;
    const errors = [];

    if (!email) errors.push('Email is required');
    if (email && !isValidEmail(email)) {
        errors.push('Invalid email format');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validate reset password request
 * @param {import('express').Request} req 
 * @param {import('express').Response} res 
 * @param {import('express').NextFunction} next 
 */
export const validateResetPassword = (req, res, next) => {
    const { token, newPassword } = req.body;
    const errors = [];

    if (!token) errors.push('Token is required');
    if (!newPassword) errors.push('New password is required');
    if (newPassword && !isValidPassword(newPassword)) {
        errors.push('Password must be at least 8 characters with uppercase, lowercase, number and special character');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};