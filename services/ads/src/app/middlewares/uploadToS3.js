import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { fileTypeFromBuffer } from 'file-type';

const s3Client = new S3Client({
    region: process.env.AWS_REGION || 'sa-east-1',
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
    }
});

const BUCKET_NAME = process.env.AWS_BUCKET_NAME;

/**
 * Upload file to S3
 */
const uploadToS3 = async (folder, base64File, fileName) => {
    try {
        // Validar configuración AWS
        if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
            throw new Error('AWS_CREDENTIALS_MISSING');
        }

        if (!BUCKET_NAME) {
            throw new Error('AWS_BUCKET_NOT_CONFIGURED');
        }

        // Validar que el archivo base64 sea válido
        if (!base64File || typeof base64File !== 'string') {
            throw new Error('Invalid file data');
        }

        // Extraer base64 data (remover data:image/jpeg;base64, si existe)
        let base64Data = base64File;
        if (base64File.startsWith('data:')) {
            const base64Parts = base64File.split(',');
            if (base64Parts.length !== 2) {
                throw new Error('Invalid data URL format');
            }
            base64Data = base64Parts[1];
        }

        // Convertir base64 a buffer
        const fileBuffer = Buffer.from(base64Data, 'base64');
        
        // Validar tamaño mínimo del buffer
        if (fileBuffer.length < 12) {
            throw new Error('File too small or corrupted');
        }

        // Detectar tipo de archivo con manejo de errores
        let fileType;
        try {
            fileType = await fileTypeFromBuffer(fileBuffer);
        } catch (error) {
            console.warn('File type detection failed, using fallback:', error.message);
            // Fallback: detectar por magic bytes básicos
            fileType = detectFileTypeByMagicBytes(fileBuffer);
        }
        
        if (!fileType) {
            throw new Error('Could not determine file type. Please ensure the file is a valid image');
        }

        // Validar tipo de archivo (solo imágenes y GIFs para ads)
        const allowedTypes = [
            'image/jpeg', 'image/png', 'image/webp', 'image/gif'
        ];
        
        if (!allowedTypes.includes(fileType.mime)) {
            throw new Error(`File type ${fileType.mime} not allowed. Only images and GIFs are supported`);
        }

        // Validar tamaño (100MB máximo)
        const maxSize = 100 * 1024 * 1024; // 100MB
        if (fileBuffer.length > maxSize) {
            throw new Error('File size exceeds 100MB limit');
        }

        // Generar key única en carpeta especificada
        const timestamp = Date.now();
        const key = `${folder}/${fileName}-${timestamp}.${fileType.ext}`;

        // Upload a S3
        const command = new PutObjectCommand({
            Bucket: BUCKET_NAME,
            Key: key,
            Body: fileBuffer,
            ContentType: fileType.mime,
            // Hacer público para lectura
            ACL: 'public-read'
        });

        await s3Client.send(command);

        // Retornar URL pública con región específica
        const region = process.env.AWS_REGION || 'sa-east-1';
        const publicUrl = `https://${BUCKET_NAME}.s3.${region}.amazonaws.com/${key}`;
        if (process.env.NODE_ENV === 'development') {
            console.log(`📁 Archivo subido a S3: ${publicUrl}`);
        }
        return publicUrl;
        
    } catch (error) {
        console.error('S3 Upload Error:', error);
        
        // Manejar errores específicos de AWS
        if (error.name === 'CredentialsProviderError' || error.message.includes('credential')) {
            throw new Error('AWS_CREDENTIALS_INVALID');
        }
        
        if (error.name === 'NoSuchBucket') {
            throw new Error('AWS_BUCKET_NOT_FOUND');
        }
        
        if (error.name === 'AccessDenied') {
            throw new Error('AWS_ACCESS_DENIED');
        }
        
        if (error.name === 'NetworkingError' || error.code === 'ENOTFOUND') {
            throw new Error('AWS_NETWORK_ERROR');
        }
        
        // Errores de validación local
        if (error.message === 'AWS_CREDENTIALS_MISSING' || 
            error.message === 'AWS_BUCKET_NOT_CONFIGURED' ||
            error.message === 'AWS_CREDENTIALS_INVALID' ||
            error.message === 'AWS_BUCKET_NOT_FOUND' ||
            error.message === 'AWS_ACCESS_DENIED' ||
            error.message === 'AWS_NETWORK_ERROR') {
            throw error;
        }
        
        throw new Error(`Upload failed: ${error.message}`);
    }
};

/**
 * Detectar tipo de archivo por magic bytes como fallback
 */
function detectFileTypeByMagicBytes(buffer) {
    if (buffer.length < 4) return null;
    
    // JPEG
    if (buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF) {
        return { mime: 'image/jpeg', ext: 'jpg' };
    }
    
    // PNG
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47) {
        return { mime: 'image/png', ext: 'png' };
    }
    
    // GIF
    if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46) {
        return { mime: 'image/gif', ext: 'gif' };
    }
    
    // WebP
    if (buffer.length >= 12 && 
        buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 &&
        buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50) {
        return { mime: 'image/webp', ext: 'webp' };
    }
    
    return null;
}

/**
 * Validar configuración AWS al inicializar
 */
export const validateAWSConfig = () => {
    const errors = [];
    
    if (!process.env.AWS_ACCESS_KEY_ID) {
        errors.push('AWS_ACCESS_KEY_ID is required');
    }
    
    if (!process.env.AWS_SECRET_ACCESS_KEY) {
        errors.push('AWS_SECRET_ACCESS_KEY is required');
    }
    
    if (!process.env.AWS_BUCKET_NAME) {
        errors.push('AWS_BUCKET_NAME is required');
    }
    
    if (!process.env.AWS_REGION) {
        errors.push('AWS_REGION is required');
    }
    
    if (errors.length > 0) {
        console.error('❌ AWS Configuration Errors:', errors);
        return false;
    }
    
    console.log('✅ AWS Configuration validated successfully');
    return true;
};

export default uploadToS3;