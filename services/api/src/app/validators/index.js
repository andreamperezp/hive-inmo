/**
 * Validators index - Export all validators
 */

// Auth validators
export { 
    validateUserRegistration, 
    validateUserLogin,
    validateGoogleAuth,
    validateResendVerification
} from './authValidators.js';

// Post validators
export {
    validateCreatePost,
    validateUpdatePost,
    validateCreateComment,
    validateReaction
} from './postValidators.js';

// Comment validators
export {
    validateUpdateComment,
    validateCreateReply,
    validateUpdateReply
} from './commentValidators.js';

// Profile validators
export {
    validateUpdateProfile,
    validateChangePassword,
    validateUserId
} from './profileValidators.js';

// Base validator utilities
export { 
    isValidEmail, 
    isValidPassword, 
    isValidLength, 
    isValidRole, 
    createValidationError,
    EMAIL_REGEX,
    PASSWORD_REGEX,
    VALID_ROLES
} from './baseValidator.js';