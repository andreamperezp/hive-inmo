import {
    isValidEmail,
    isValidPassword,
    isValidLength,
    isValidRole,
    createValidationError
} from './baseValidator.js';
import { requiresLicense, LICENSE_FIELDS } from '../config/accountReview.js';

/**
 * Authentication validators
 */

/**
 * Validate user registration data
 * @param {import('express').Request} req 
 * @param {import('express').Response} res 
 * @param {import('express').NextFunction} next 
 */
export const validateUserRegistration = (req, res, next) => {
    const {
        email, password, firstName, lastName, roleKey = 'persona',
        phone, dni, province, city, industry, company, industrialSectors,
        businessName, representative, locality, address,
        employeesCount, websiteUrl, linkedinUrl, bio,
        logoFile, statuteFile
    } = req.body;
    const errors = [];

    // Common required fields
    if (!email) errors.push('Email is required');
    if (!password) errors.push('Password is required');

    // Email format validation
    if (email && !isValidEmail(email)) {
        errors.push('Invalid email format');
    }

    // Password strength validation
    if (password && !isValidPassword(password)) {
        errors.push('Password must be at least 8 characters with uppercase, lowercase and number');
    }

    // Phone validation
    if (phone && !isValidLength(phone, 8, 20)) {
        errors.push('Phone must be between 8 and 20 characters');
    }

    // Role-specific validations
    if (roleKey === 'persona') {
        // Required fields for persona
        if (!firstName) errors.push('First name is required for persona');
        if (!lastName) errors.push('Last name is required for persona');

        // Length validations for persona
        if (firstName && !isValidLength(firstName, 1, 100)) {
            errors.push('First name must be between 1 and 100 characters');
        }
        if (lastName && !isValidLength(lastName, 1, 100)) {
            errors.push('Last name must be between 1 and 100 characters');
        }

        // Etapa 2: ocupación obligatoria; matrícula si es martillero / corredor
        const { occupation } = req.body;
        if (!occupation || !String(occupation).trim()) {
            errors.push('Occupation is required for persona');
        } else if (!isValidLength(String(occupation).trim(), 2, 120)) {
            errors.push('Occupation must be between 2 and 120 characters');
        } else if (requiresLicense(occupation)) {
            LICENSE_FIELDS.forEach((f) => {
                if (!req.body[f] || !String(req.body[f]).trim()) errors.push(`${f} is required for licensed brokers`);
            });
        }
    } else if (roleKey === 'parque_industrial') {
        // Etapa 2: ya no se crean cuentas de parque industrial
        errors.push('Invalid role key');
    } else if (roleKey === 'empresa') {
        // Required fields for business
        if (!businessName) errors.push('Business name is required');
        if (!representative) errors.push('Representative is required');
        if (!province) errors.push('Province is required');
        if (!locality) errors.push('Locality is required');
        if (!address) errors.push('Address is required');

        // Etapa 2: toda empresa es inmobiliaria y declara su martillero
        if (!req.body.brokerName || !String(req.body.brokerName).trim()) {
            errors.push('Broker name is required');
        }
        LICENSE_FIELDS.forEach((f) => {
            if (!req.body[f] || !String(req.body[f]).trim()) errors.push(`${f} is required`);
        });

        // Length validations for business
        if (businessName && !isValidLength(businessName, 1, 255)) {
            errors.push('Business name must be between 1 and 255 characters');
        }
        if (representative && !isValidLength(representative, 1, 255)) {
            errors.push('Representative must be between 1 and 255 characters');
        }
    }

    // Optional field validations
    if (employeesCount && (employeesCount < 0 || employeesCount > 999999)) {
        errors.push('Employees count must be between 0 and 999999');
    }

    // Bio validation (opcional)
    if (bio && !isValidLength(bio, 1, 2600)) {
        errors.push('Bio must be between 1 and 2600 characters');
    }

    // Role key validation
    if (!isValidRole(roleKey)) {
        errors.push('Invalid role key');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validate user login data
 * @param {import('express').Request} req 
 * @param {import('express').Response} res 
 * @param {import('express').NextFunction} next 
 */
export const validateUserLogin = (req, res, next) => {
    const { email, password } = req.body;
    const errors = [];

    // Required fields validation
    if (!email) errors.push('Email is required');
    if (!password) errors.push('Password is required');

    // Email format validation
    if (email && !isValidEmail(email)) {
        errors.push('Invalid email format');
    }

    // Password minimum length
    if (password && !isValidLength(password, 1)) {
        errors.push('Password cannot be empty');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validate Google authentication data
 * @param {import('express').Request} req 
 * @param {import('express').Response} res 
 * @param {import('express').NextFunction} next 
 */
export const validateGoogleAuth = (req, res, next) => {
    const { idToken } = req.body;
    const errors = [];

    if (!idToken) errors.push('ID token is required');
    if (idToken && typeof idToken !== 'string') {
        errors.push('ID token must be a string');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validate resend verification email data
 * @param {import('express').Request} req 
 * @param {import('express').Response} res 
 * @param {import('express').NextFunction} next 
 */
export const validateResendVerification = (req, res, next) => {
    const { permanentToken } = req.body;
    const errors = [];

    if (!permanentToken) errors.push('Permanent token is required');
    if (permanentToken && typeof permanentToken !== 'string') {
        errors.push('Permanent token must be a string');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};