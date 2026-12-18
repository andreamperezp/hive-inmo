import { validateAWSConfig } from './uploadToS3.js';

/**
 * Middleware para validar configuración AWS al inicializar
 */
export const validateAWSMiddleware = (req, res, next) => {
    // Solo validar en desarrollo para debugging
    if (process.env.NODE_ENV === 'development') {
        if (!validateAWSConfig()) {
            return res.status(500).json({
                error: 'Configuration Error',
                message: 'AWS configuration is incomplete'
            });
        }
    }
    next();
};

/**
 * Validar configuración AWS al iniciar servidor
 */
export const initAWSValidation = () => {
    console.log('🔍 Validando configuración AWS...');
    
    const isValid = validateAWSConfig();
    
    if (!isValid) {
        console.error('❌ Error: Configuración AWS incompleta');
        console.error('📋 Verifica las siguientes variables de entorno:');
        console.error('   - AWS_ACCESS_KEY_ID');
        console.error('   - AWS_SECRET_ACCESS_KEY');
        console.error('   - AWS_BUCKET_NAME');
        console.error('   - AWS_REGION');
        
        if (process.env.NODE_ENV === 'production') {
            console.error('🚨 Servidor no puede iniciar sin configuración AWS válida');
            process.exit(1);
        } else {
            console.warn('⚠️  Continuando en modo desarrollo con configuración AWS incompleta');
        }
    }
    
    return isValid;
};