export const globalErrorHandler = (err, req, res, next) => {
    console.error('Error:', err);

    // Errores de capacidad insuficiente
    if (err.message && err.message.startsWith('INSUFFICIENT_CAPACITY:')) {
        const errorData = JSON.parse(err.message.replace('INSUFFICIENT_CAPACITY:', ''));
        return res.status(409).json({
            error: 'Insufficient Capacity',
            message: `No hay suficiente espacio en la posición ${errorData.position} para un anuncio de ${errorData.dailyMinutes} minutos diarios`,
            details: {
                position: errorData.position,
                requested: {
                    dailyMinutes: errorData.dailyMinutes,
                    minutesPerSlot: errorData.minutesPerSlot
                },
                availability: {
                    totalAvailable: errorData.totalAvailable,
                    totalRequired: errorData.totalRequired,
                    shortage: errorData.shortage,
                    byTimeSlot: errorData.availability
                },
                suggestions: errorData.suggestions
            }
        });
    }

    // Errores de capacidad insuficiente en fechas específicas
    if (err.message && err.message.startsWith('INSUFFICIENT_CAPACITY_DATES:')) {
        const errorData = JSON.parse(err.message.replace('INSUFFICIENT_CAPACITY_DATES:', ''));
        return res.status(409).json({
            error: 'Insufficient Capacity',
            message: errorData.message,
            details: {
                position: errorData.position,
                dailyMinutes: errorData.dailyMinutes,
                unavailableDates: errorData.unavailableDates,
                suggestion: 'Selecciona fechas diferentes o reduce los minutos diarios del anuncio'
            }
        });
    }

    // Errores específicos del dominio
    if (err.message === 'Client not found') {
        return res.status(404).json({
            error: 'Not Found',
            message: 'Client not found'
        });
    }

    if (err.message === 'Advertisement not found') {
        return res.status(404).json({
            error: 'Not Found',
            message: 'Advertisement not found'
        });
    }

    if (err.message === 'Not authorized to update this advertisement') {
        return res.status(403).json({
            error: 'Forbidden',
            message: 'Not authorized to update this advertisement'
        });
    }

    if (err.message === 'Cannot update expired advertisement') {
        return res.status(400).json({
            error: 'Bad Request',
            message: 'Cannot update expired advertisement'
        });
    }

    if (err.message === 'Minimum contract duration is 15 days') {
        return res.status(422).json({
            error: 'Validation Error',
            message: 'Minimum contract duration is 15 days'
        });
    }

    if (err.message === 'Block not found') {
        return res.status(404).json({
            error: 'Not Found',
            message: 'Block not found'
        });
    }

    if (err.message === 'Position not found') {
        return res.status(404).json({
            error: 'Not Found',
            message: 'Position not found'
        });
    }

    if (err.message === 'Package not found') {
        return res.status(404).json({
            error: 'Not Found',
            message: 'Package not found'
        });
    }

    if (err.message === 'No active blocks available') {
        return res.status(404).json({
            error: 'Not Found',
            message: 'No active blocks available'
        });
    }

    if (err.message.includes('Failed to fetch client data')) {
        return res.status(503).json({
            error: 'Service Unavailable',
            message: 'Unable to verify client information'
        });
    }

    // Errores específicos de AWS S3
    if (err.message === 'AWS_CREDENTIALS_MISSING') {
        return res.status(500).json({
            error: 'Configuration Error',
            message: 'AWS credentials not configured properly'
        });
    }

    if (err.message === 'AWS_CREDENTIALS_INVALID') {
        return res.status(500).json({
            error: 'Configuration Error',
            message: 'AWS credentials are invalid or expired'
        });
    }

    if (err.message === 'AWS_BUCKET_NOT_CONFIGURED') {
        return res.status(500).json({
            error: 'Configuration Error',
            message: 'AWS S3 bucket not configured'
        });
    }

    if (err.message === 'AWS_BUCKET_NOT_FOUND') {
        return res.status(500).json({
            error: 'Configuration Error',
            message: 'AWS S3 bucket does not exist'
        });
    }

    if (err.message === 'AWS_ACCESS_DENIED') {
        return res.status(500).json({
            error: 'Configuration Error',
            message: 'AWS S3 access denied - check bucket permissions'
        });
    }

    if (err.message === 'AWS_NETWORK_ERROR') {
        return res.status(503).json({
            error: 'Service Unavailable',
            message: 'Unable to connect to AWS S3 service'
        });
    }

    // Errores de upload de archivos
    if (err.message && err.message.startsWith('Upload failed:')) {
        return res.status(422).json({
            error: 'Upload Error',
            message: err.message
        });
    }

    if (err.message === 'Invalid file data') {
        return res.status(422).json({
            error: 'Validation Error',
            message: 'Invalid file data provided'
        });
    }

    if (err.message === 'Invalid data URL format') {
        return res.status(422).json({
            error: 'Validation Error',
            message: 'Invalid file format - please provide a valid base64 image'
        });
    }

    if (err.message === 'File too small or corrupted') {
        return res.status(422).json({
            error: 'Validation Error',
            message: 'File appears to be corrupted or too small'
        });
    }

    if (err.message === 'File size exceeds 100MB limit') {
        return res.status(422).json({
            error: 'Validation Error',
            message: 'File size exceeds 100MB limit'
        });
    }

    if (err.message && err.message.includes('Could not determine file type')) {
        return res.status(422).json({
            error: 'Validation Error',
            message: 'Invalid file type - only images and GIFs are supported'
        });
    }

    if (err.message && err.message.includes('not allowed')) {
        return res.status(422).json({
            error: 'Validation Error',
            message: 'File type not supported - only JPEG, PNG, WebP and GIF images are allowed'
        });
    }

    // Errores de validación
    if (err.name === 'ValidationError') {
        return res.status(422).json({
            error: 'Validation Error',
            message: err.message,
            details: err.details || []
        });
    }

    // Errores de Sequelize
    if (err.name === 'SequelizeValidationError') {
        return res.status(422).json({
            error: 'Validation Error',
            message: 'Database validation failed',
            details: err.errors.map(e => e.message)
        });
    }

    if (err.name === 'SequelizeUniqueConstraintError') {
        return res.status(409).json({
            error: 'Conflict',
            message: 'Resource already exists'
        });
    }

    if (err.name === 'SequelizeDatabaseError') {
        // Error específico de UUID inválido
        if (err.original && err.original.code === '22P02' && 
            err.original.message && err.original.message.includes('invalid input syntax for type uuid')) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'Invalid ID format'
            });
        }
        
        // Otros errores de base de datos
        return res.status(500).json({
            error: 'Database Error',
            message: 'Database operation failed'
        });
    }

    // Errores de validación de UUID
    if (err.message === 'Invalid ID format' || err.message === 'Invalid adId format') {
        return res.status(400).json({
            error: 'Bad Request',
            message: err.message
        });
    }

    // Error genérico
    res.status(500).json({
        error: 'Internal Server Error',
        message: 'An unexpected error occurred'
    });
};