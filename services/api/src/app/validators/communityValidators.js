import {
    isValidLength,
    isValidUUID,
    isValidEmail,
    createValidationError
} from './baseValidator.js';

/**
 * Validate community creation
 */
export const validateCreateCommunity = (req, res, next) => {
    const { name, sector, bio } = req.body;
    const errors = [];

    if (!name) {
        errors.push('Community name is required');
    } else if (!isValidLength(name, 1, 255)) {
        errors.push('Community name must be between 1 and 255 characters');
    }

    if (!sector) {
        errors.push('Sector is required');
    } else if (!isValidLength(sector, 1, 100)) {
        errors.push('Sector must be between 1 and 100 characters');
    }

    if (bio && !isValidLength(bio, 1, 500)) {
        errors.push('Bio must be between 1 and 500 characters');
    }

    if (req.body.visibility && !['public', 'private'].includes(req.body.visibility)) {
        errors.push('Visibility must be either public or private');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validate get communities query
 */
export const validateGetCommunities = (req, res, next) => {
    let { page = 1, limit = 10, search } = req.query;
    const errors = [];

    page = parseInt(page);
    limit = parseInt(limit);

    if (isNaN(page) || page < 1) {
        errors.push('Page must be a positive integer');
    }

    if (isNaN(limit) || limit < 1 || limit > 100) {
        errors.push('Limit must be between 1 and 100');
    }

    if (search && !isValidLength(search, 1, 100)) {
        errors.push('Search term must be between 1 and 100 characters');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    req.query.page = page;
    req.query.limit = limit;
    next();
};

/**
 * Validate sent invitations query
 */
export const validateGetSentInvitations = (req, res, next) => {
    let { page = 1, limit = 10, status } = req.query;
    const errors = [];
    const validStatuses = ['pending', 'accepted', 'rejected', 'cancelled', 'expired'];

    page = parseInt(page);
    limit = parseInt(limit);

    if (isNaN(page) || page < 1) {
        errors.push('Page must be a positive integer');
    }

    if (isNaN(limit) || limit < 1 || limit > 100) {
        errors.push('Limit must be between 1 and 100');
    }

    if (status && !validStatuses.includes(status)) {
        errors.push(`Status must be one of: ${validStatuses.join(', ')}`);
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    req.query.page = page;
    req.query.limit = limit;
    next();
};

/**
 * Validate community ID parameter
 */
export const validateGetCommunity = (req, res, next) => {
    const { id } = req.params;

    if (!isValidUUID(id)) {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'Invalid community ID format'
        });
    }

    next();
};

/**
 * Validate search communities
 */
export const validateSearchCommunities = (req, res, next) => {
    const { q: query, limit = 10, page = 1 } = req.query;
    const errors = [];

    // Query es opcional - si no está presente, traer todas las comunidades
    if (query && !isValidLength(query, 2, 100)) {
        errors.push('Search query must be between 2 and 100 characters');
    }

    const parsedLimit = parseInt(limit);
    const parsedPage = parseInt(page);

    if (isNaN(parsedLimit) || parsedLimit < 1 || parsedLimit > 50) {
        errors.push('Limit must be between 1 and 50');
    }

    if (isNaN(parsedPage) || parsedPage < 1) {
        errors.push('Page must be a positive integer');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    req.query.limit = parsedLimit;
    req.query.page = parsedPage;
    next();
};

/**
 * Validate join request
 */
export const validateJoinRequest = (req, res, next) => {
    const { message } = req.body;

    if (message && !isValidLength(message, 1, 500)) {
        return res.status(422).json(createValidationError([
            'Message must be between 1 and 500 characters'
        ]));
    }

    next();
};

/**
 * Validate handle join request
 */
export const validateHandleJoinRequest = (req, res, next) => {
    const { status } = req.body;
    const { communityId } = req.query;
    const validStatuses = ['approved', 'rejected'];
    const errors = [];

    if (!status) {
        errors.push('Status is required');
    } else if (!validStatuses.includes(status)) {
        errors.push(`Status must be one of: ${validStatuses.join(', ')}`);
    }

    if (communityId && !isValidUUID(communityId)) {
        errors.push('Invalid community ID format');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validate invitation creation
 */
export const validateCreateInvitation = (req, res, next) => {
    const { userId } = req.params;

    if (!userId) {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'User ID is required'
        });
    }

    if (!isValidUUID(userId)) {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'Invalid user ID format'
        });
    }

    next();
};

/**
 * Validate community update
 */
export const validateUpdateCommunity = (req, res, next) => {
    const { name, sector, bio } = req.body;
    const errors = [];

    // Todos los campos son opcionales en update
    if (name !== undefined) {
        if (!isValidLength(name, 1, 255)) {
            errors.push('Community name must be between 1 and 255 characters');
        }
    }

    if (sector !== undefined) {
        if (!isValidLength(sector, 1, 100)) {
            errors.push('Sector must be between 1 and 100 characters');
        }
    }

    if (bio !== undefined && bio !== null && bio.length > 500) {
        errors.push('Bio must not exceed 500 characters');
    }

    if (req.body.visibility !== undefined && !['public', 'private'].includes(req.body.visibility)) {
        errors.push('Visibility must be either public or private');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};
/**
 * Validate community avatar upload
 */
export const validateCommunityAvatarUpload = (req, res, next) => {
    const { avatarFile } = req.body;
    const errors = [];

    if (!avatarFile) {
        errors.push('Avatar file is required');
    } else if (typeof avatarFile !== 'string') {
        errors.push('Avatar file must be base64 string');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};

/**
 * Validate community banner upload
 */
export const validateCommunityBannerUpload = (req, res, next) => {
    const { bannerFile } = req.body;
    const errors = [];

    if (!bannerFile) {
        errors.push('Banner file is required');
    } else if (typeof bannerFile !== 'string') {
        errors.push('Banner file must be base64 string');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    next();
};
export const validateSearchUsersToInvite = (req, res, next) => {
    let { page = 1, limit = 10, search = '' } = req.query;
    const errors = [];

    page = parseInt(page);
    limit = parseInt(limit);

    if (isNaN(page) || page < 1) {
        errors.push('Page must be a positive integer');
    }

    if (isNaN(limit) || limit < 1 || limit > 50) {
        errors.push('Limit must be between 1 and 50');
    }

    if (search && !isValidLength(search, 1, 100)) {
        errors.push('Search term must be between 1 and 100 characters');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    req.query.page = page;
    req.query.limit = limit;
    next();
};
export const validateRemoveMember = (req, res, next) => {
    const { userId } = req.params;

    if (!userId) {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'User ID is required'
        });
    }

    if (!isValidUUID(userId)) {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'Invalid user ID format'
        });
    }

    next();
};

/**
 * Validate get received requests query
 */
export const validateGetReceivedRequests = (req, res, next) => {
    let { page = 1, limit = 10, status, communityId } = req.query;
    const errors = [];
    const validStatuses = ['pending', 'approved', 'rejected'];

    page = parseInt(page);
    limit = parseInt(limit);

    if (isNaN(page) || page < 1) {
        errors.push('Page must be a positive integer');
    }

    if (isNaN(limit) || limit < 1 || limit > 100) {
        errors.push('Limit must be between 1 and 100');
    }

    if (status && !validStatuses.includes(status)) {
        errors.push(`Status must be one of: ${validStatuses.join(', ')}`);
    }

    if (communityId && !isValidUUID(communityId)) {
        errors.push('Invalid community ID format');
    }

    if (errors.length > 0) {
        return res.status(422).json(createValidationError(errors));
    }

    req.query.page = page;
    req.query.limit = limit;
    next();
};