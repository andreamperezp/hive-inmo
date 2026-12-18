import {
    isValidLength,
    isValidPassword,
    isValidEmail,
    createValidationError
} from './baseValidator.js';

/**
 * Helper para validar campos opcionales
 */
const validateOptionalField = (value, validator, errorMessage) => {
    return value !== undefined && value !== null && !validator(value);
};

/**
 * Validate update profile data
 * @param {import('express').Request} req 
 * @param {import('express').Response} res 
 * @param {import('express').NextFunction} next 
 */
export const validateUpdateProfile = (req, res, next) => {
    const {
        firstName, lastName, phone, province, city, industry, bio, company, industrialSectors,
        websiteUrl, linkedinUrl, representative, businessName,
        locality, address, employeesCount
    } = req.body;
    const errors = [];

    // Validaciones comunes
    if (validateOptionalField(firstName, (v) => isValidLength(v, 1, 100))) {
        errors.push('First name must be between 1 and 100 characters');
    }
    if (validateOptionalField(lastName, (v) => isValidLength(v, 1, 100))) {
        errors.push('Last name must be between 1 and 100 characters');
    }
    if (validateOptionalField(phone, (v) => isValidLength(v, 8, 20))) {
        errors.push('Phone must be between 8 and 20 characters');
    }
    if (bio !== undefined && bio !== null && bio.length > 2600) {
        errors.push('Bio must not exceed 2600 characters');
    }

    // Validaciones para personas
    if (province !== undefined && province !== null && !isValidLength(province, 1, 100)) {
        errors.push('Province must be between 1 and 100 characters');
    }
    if (city !== undefined && city !== null && !isValidLength(city, 1, 100)) {
        errors.push('City must be between 1 and 100 characters');
    }
    if (industry !== undefined && industry !== null && !isValidLength(industry, 1, 150)) {
        errors.push('Industry must be between 1 and 150 characters');
    }
    if (company !== undefined && company !== null && !isValidLength(company, 1, 255)) {
        errors.push('Company must be between 1 and 255 characters');
    }
    if (industrialSectors !== undefined && industrialSectors !== null) {
        if (!Array.isArray(industrialSectors)) {
            errors.push('Industrial sectors must be an array');
        } else if (industrialSectors.length > 10) {
            errors.push('Maximum 10 industrial sectors allowed');
        }
    }

    // Validaciones para empresas/parques
    if (businessName !== undefined && businessName !== null && !isValidLength(businessName, 1, 255)) {
        errors.push('Business name must be between 1 and 255 characters');
    }
    if (representative !== undefined && representative !== null && !isValidLength(representative, 1, 255)) {
        errors.push('Representative must be between 1 and 255 characters');
    }
    if (locality !== undefined && locality !== null && !isValidLength(locality, 1, 255)) {
        errors.push('Locality must be between 1 and 255 characters');
    }
    if (address !== undefined && address !== null && !isValidLength(address, 1, 500)) {
        errors.push('Address must be between 1 and 500 characters');
    }
    if (employeesCount !== undefined && employeesCount !== null) {
        const count = parseInt(employeesCount);
        if (isNaN(count) || count < 0 || count > 999999) {
            errors.push('Employees count must be between 0 and 999999');
        }
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validate change password data
 * @param {import('express').Request} req 
 * @param {import('express').Response} res 
 * @param {import('express').NextFunction} next 
 */
export const validateChangePassword = (req, res, next) => {
    const { currentPassword, newPassword } = req.body;
    const errors = [];

    if (!currentPassword) {
        errors.push('Current password is required');
    }
    if (!newPassword) {
        errors.push('New password is required');
    }
    if (newPassword && !isValidPassword(newPassword)) {
        errors.push('New password must be at least 8 characters with uppercase, lowercase and number');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validate change email data
 * @param {import('express').Request} req 
 * @param {import('express').Response} res 
 * @param {import('express').NextFunction} next 
 */
export const validateChangeEmail = (req, res, next) => {
    const { email } = req.body;
    const errors = [];

    if (!email) {
        errors.push('Email is required');
    }
    if (email && !isValidEmail(email)) {
        errors.push('Invalid email format');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validate user ID parameter
 * @param {import('express').Request} req 
 * @param {import('express').Response} res 
 * @param {import('express').NextFunction} next 
 */
export const validateUserId = (req, res, next) => {
    const { id } = req.params;
    const errors = [];

    if (!id) {
        errors.push('User ID is required');
    }
    // Simple UUID format check
    if (id && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
        errors.push('Invalid user ID format');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validate email change verification token
 * @param {import('express').Request} req 
 * @param {import('express').Response} res 
 * @param {import('express').NextFunction} next 
 */
export const validateEmailChangeToken = (req, res, next) => {
    const { token } = req.params;
    const errors = [];

    if (!token) {
        errors.push('Verification token is required');
    }
    if (token && (typeof token !== 'string' || token.length < 32)) {
        errors.push('Invalid token format');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};