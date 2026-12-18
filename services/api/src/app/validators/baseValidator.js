/**
 * Base validator utilities
 */

/**
 * Email validation regex
 */
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Password strength regex (min 8 chars, uppercase, number, caracterSpecial)
 */
export const PASSWORD_REGEX = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>]).{8,}$/;

/**
 * UUID validation regex
 */
export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Valid role keys
 */
export const VALID_ROLES = ['persona', 'empresa', 'parque_industrial', 'super_admin'];

/**
 * Validate email format
 * @param {string} email 
 * @returns {boolean}
 */
export const isValidEmail = (email) => {
    if (!email || typeof email !== 'string') {
        return false;
    }
    return EMAIL_REGEX.test(email);
};

/**
 * Validate password strength
 * @param {string} password 
 * @returns {boolean}
 */
export const isValidPassword = (password) => {
    if (!password || typeof password !== 'string') {
        return false;
    }
    return PASSWORD_REGEX.test(password);
};

/**
 * Validate string length
 * @param {string} str 
 * @param {number} min 
 * @param {number} max 
 * @returns {boolean}
 */
export const isValidLength = (str, min = 1, max = 255) => {
    if (!str) return false;
    const trimmed = str.trim();
    return trimmed.length >= min && trimmed.length <= max;
};

/**
 * Validate role key
 * @param {string} roleKey 
 * @returns {boolean}
 */
export const isValidRole = (roleKey) => {
    return VALID_ROLES.includes(roleKey);
};

/**
 * Validate URL format
 * @param {string} url 
 * @returns {boolean}
 */
export const isValidUrl = (url) => {
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
};

/**
 * Validate UUID format
 * @param {string} uuid 
 * @returns {boolean}
 */
export const isValidUUID = (uuid) => {
    if (!uuid || typeof uuid !== 'string') {
        return false;
    }
    return UUID_REGEX.test(uuid);
};

/**
 * Validate phone format
 * @param {string} phone 
 * @returns {boolean}
 */
export const isValidPhone = (phone) => {
    if (!phone || typeof phone !== 'string') {
        return false;
    }
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    return phoneRegex.test(phone);
};

/**
 * Create validation error response
 * @param {Array} errors 
 * @returns {Object}
 */
export const createValidationError = (errors) => {
    return {
        error: 'Validation Error',
        message: 'Invalid input data',
        details: errors
    };
};