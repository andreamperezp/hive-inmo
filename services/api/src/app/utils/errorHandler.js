/**
 * AsyncHandler wrapper for async route handlers
 * @param {Function} fn - Async function to wrap
 * @returns {Function} Express middleware function
 */
export const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * Global error handler middleware
 * @param {Error} err - Error object
 * @param {import('express').Request} req - Express request
 * @param {import('express').Response} res - Express response
 * @param {import('express').NextFunction} next - Express next function
 */
export const globalErrorHandler = (err, req, res, next) => {
    console.error('Error:', err);
    console.error('Error message:', err.message);

    // Sequelize errors
    if (err.name === 'SequelizeUniqueConstraintError') {
        return res.status(409).json({
            error: 'Conflict',
            message: 'Email already exists'
        });
    }

    // Multer errors (File upload)
    if (err.name === 'MulterError') {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'El archivo es demasiado grande. El tamaño máximo permitido es 100MB.'
            });
        }
        return res.status(400).json({
            error: 'Bad Request',
            message: `Error al subir el archivo: ${err.message}`
        });
    }

    // Validation errors
    if (err.name === 'ValidationError') {
        return res.status(422).json({
            error: 'Validation Error',
            message: err.message,
            details: err.details || []
        });
    }

    // Authentication errors
    if (err.message === 'Unauthorized' ||
        err.message === 'Email not verified. A new verification email has been sent to your inbox.' ||
        err.message === 'Invitation has expired' ||
        err.message === 'Invalid or expired invitation' ||
        err.message === 'Current password is incorrect' ||
        err.message === 'This community is private. Please log in to see its content.') {
        return res.status(401).json({
            error: 'Unauthorized',
            message: err.message
        });
    }

    // URL Preview & File Processing errors
    if (err.message === 'Invalid URL format' ||
        err.message === 'Only HTTP and HTTPS protocols are allowed' ||
        err.message === 'Local URLs are not allowed' ||
        err.message === 'URL must return HTML content' ||
        err.message === 'URL not found' ||
        err.message === 'Access forbidden' ||
        err.message === 'Request timeout' ||
        err.message === 'YouTube video not found' ||
        err.message === 'YouTube API quota exceeded' ||
        err.message === 'Failed to fetch URL' ||
        err.message === 'Failed to fetch YouTube data' ||
        // Excel processing errors
        err.message === 'El archivo Excel está vacío o no tiene datos válidos' ||
        err.message === 'Solo se permiten archivos Excel (.xlsx, .xls)' ||
        err.message === 'No se ha proporcionado ningún archivo Excel' ||
        err.message === 'No se pudo leer el archivo Excel. Asegúrese de que no esté dañado.'
    ) {
        return res.status(400).json({
            error: 'Bad Request',
            message: err.message
        });
    }

    // Payment and subscription errors
    if (err.message === 'Plan not found or inactive' ||
        err.message === 'User already has active subscription' ||
        err.message === 'Subscription not found' ||
        err.message === 'Subscription already active' ||
        err.message === 'No active subscription found' ||
        err.message === 'Payment not found' ||
        err.message === 'Payment is not pending' ||
        err.message === 'Pending payment already exists for this reference' ||
        err.message === 'Plan key already exists' ||
        err.message === 'Use upgrade endpoint for higher tier plans. POST /subscriptions/me/upgrade' ||
        err.message === 'Can only upgrade to higher tier plans' ||
        err.message === 'Target plan not found or inactive' ||
        err.message === 'subscriptionId is required for plan payments' ||
        err.message === 'Failed to create payment preference' ||
        err.message === 'Subscription not found or unauthorized') {
        return res.status(400).json({
            error: 'Bad Request',
            message: err.message
        });
    }

    // Bad request errors
    if (err.message === 'Cannot send contact request to yourself' ||
        err.message === 'Cannot request to join your own community' ||
        err.message === 'Cannot share posts from community where you are blocked' ||
        err.message === 'Cannot invite yourself' ||
        err.message === 'User not found or inactive' ||
        err.message === 'Invalid security parameter' ||
        err.message === 'Invalid ID format' ||
        err.message === 'Invalid user ID format' ||
        err.message === 'Invalid comment ID format' ||
        err.message === 'Invalid user role' ||
        err.message === 'Invalid status value' ||
        err.message === 'Invalid credentials' ||
        err.message === 'Invalid role' ||
        err.message === 'Invalid refresh token' ||
        err.message === 'Invalid token' ||
        err.message === 'Invalid Google ID token' ||
        err.message === 'Invalid permanent token' ||
        err.message === 'Invalid avatar URL' ||
        err.message === 'Invalid banner URL' ||
        err.message === 'Either content or media file is required' ||
        err.message === 'Missing required fields for persona role' ||
        err.message === 'Missing required fields for business role' ||
        err.message === 'Invalid user data for token generation' ||
        err.message === 'Email, token and permanentToken are required' ||
        err.message === 'Email and token are required' ||
        err.message === 'Email, token, communityName and inviterName are required' ||
        err.message === 'Valid Google ID token is required' ||
        err.message === 'userId and profileData are required' ||
        err.message === 'Cannot modify deleted user' ||
        err.message === 'Cannot logout deleted user' ||
        err.message === 'User already deleted' ||
        err.message === 'Post already deleted' ||
        err.message === 'Search query must be at least 2 characters long' ||
        err.message === 'Personas cannot create communities' ||
        err.message === 'User is not a member of this community' ||
        err.message === 'Free plan users cannot create communities' ||
        err.message === 'Basic plan users can create maximum 1 community' ||
        err.message === 'Basic plan users can create maximum 2 communities' ||
        err.message === 'Free plan users can create maximum 1 community' ||
        err.message === 'Invalid role for creating communities' ||
        err.message === 'Solo las inmobiliarias pueden crear comunidades privadas' ||
        err.message === 'Usuario no encontrado' ||
        err.message === 'El archivo Excel está vacío o no tiene datos válidos' ||
        err.message === 'Solo se permiten archivos Excel (.xlsx, .xls)' ||
        err.message === 'No se ha proporcionado ningún archivo Excel' ||
        err.message === 'No se pudo leer el archivo Excel. Asegúrese de que no esté dañado.' ||
        err.message.includes('pueden crear máximo')) {
        return res.status(400).json({
            error: 'Bad Request',
            message: err.message
        });
    }

    // Not found errors
    if (err.message.includes('not found') ||
        err.message.includes('no encontrado') ||
        err.message.includes('no encontrada') ||
        err.message.includes('no existe') ||
        err.message === 'No account found with this email. Please register first.' ||
        err.message === 'Reaction not found' ||
        err.message === 'Comment reaction not found' ||
        err.message === 'Share reaction not found' ||
        err.message === 'Reply reaction not found' ||
        err.message === 'User not found' ||
        err.message === 'Post not found' ||
        err.message === 'Consultancy not found') {
        return res.status(404).json({
            error: 'Not Found',
            message: err.message
        });
    }

    // Conflict errors
    if (err.message.includes('already exists') ||
        err.message === 'Users are already contacts' ||
        err.message === 'User already has a pending invitation' ||
        err.message === 'Request already processed' ||
        err.message === 'Contact request already exists' ||
        err.message === 'Request already exists' ||
        err.message === 'Email already verified' ||
        err.message === 'Email already in use' ||
        err.message.includes('Email already in use') ||
        err.message === 'Cannot cancel processed request') {
        return res.status(409).json({
            error: 'Conflict',
            message: err.message
        });
    }

    // Forbidden errors - Account blocked should be first
    if (err.message === 'Account was rejected') {
        return res.status(403).json({
            error: 'Forbidden',
            code: 'ACCOUNT_REJECTED',
            message: err.message
        });
    }

    if (err.message === 'Account is blocked') {
        return res.status(403).json({
            error: 'Forbidden',
            message: err.message
        });
    }

    // Other forbidden errors
    if (err.message === 'Account is inactive' ||
        err.message === 'Account has been deleted' ||
        err.message === 'Account has been suspended' ||
        err.message === 'Token expired or account inactive' ||
        err.message.includes('Only') || err.message.includes('creator') || err.message.includes('companies and industrial parks') ||
        err.message.includes('creador') || err.message.includes('no autorizada') ||
        err.message === 'No tienes permisos para importar usuarios a esta comunidad' ||
        err.message === 'Not authorized to update this request' ||
        err.message === 'Not authorized to cancel this request' ||
        err.message === 'Not authorized to update this share' ||
        err.message === 'Not authorized to delete this share' ||
        err.message === 'You are blocked from this community' ||
        err.message === 'This community is private. You must be a member to see its content.' ||
        err.message === 'Only the creator, administrators, and moderators can post in this community.' ||
        err.message.includes('unauthorized')) {
        return res.status(403).json({
            error: 'Forbidden',
            message: err.message
        });
    }

    // Service unavailable errors
    if (err.message.includes('ADS Service unavailable')) {
        return res.status(503).json({
            error: 'Service Unavailable',
            message: 'Advertisement service is temporarily unavailable. Please try again later.'
        });
    }

    // Server configuration errors
    if (err.message === 'SENDGRID_API_KEY environment variable is required' ||
        err.message === 'GOOGLE_CLIENT_ID environment variable is required' ||
        err.message.startsWith('Failed to send')) {
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Service configuration error'
        });
    }

    // Generic server error
    res.status(500).json({
        error: 'Internal Server Error',
        message: 'An unexpected error occurred'
    });
};