import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';

// Modo local (STORAGE_DRIVER=local): los archivos se guardan en services/api/uploads
// y el backend los sirve en /api/v{VERSION}/uploads. Pensado para probar sin S3.
export const LOCAL_UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
const isLocalStorage = () => process.env.STORAGE_DRIVER === 'local';

// Initialize S3 client only if credentials are available
let s3Client = null;

if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
  s3Client = new S3Client({
    region: process.env.AWS_REGION || 'sa-east-1',
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
  });
}

// Allowed file types for different contexts
const ALLOWED_FILE_TYPES = {
  logos: {
    mimes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
    extensions: ['jpg', 'jpeg', 'png', 'webp'],
    maxSize: 100 * 1024 * 1024 // 100MB
  },
  statutes: {
    mimes: ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'],
    extensions: ['pdf', 'jpg', 'jpeg', 'png'],
    maxSize: 100 * 1024 * 1024 // 100MB
  },
  avatars: {
    mimes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
    extensions: ['jpg', 'jpeg', 'png', 'webp'],
    maxSize: 100 * 1024 * 1024 // 100MB
  },
  posts: {
    mimes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
    extensions: ['jpg', 'jpeg', 'png', 'webp'],
    maxSize: 100 * 1024 * 1024 // 100MB
  },
  banners: {
    mimes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
    extensions: ['jpg', 'jpeg', 'png', 'webp'],
    maxSize: 100 * 1024 * 1024 // 100MB
  },
  communities: {
    mimes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
    extensions: ['jpg', 'jpeg', 'png', 'webp'],
    maxSize: 100 * 1024 * 1024 // 100MB
  },
  ads: {
    mimes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
    extensions: ['jpg', 'jpeg', 'png', 'webp'],
    maxSize: 10 * 1024 * 1024 // 10MB
  },
  moderacion: {
    mimes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
    extensions: ['jpg', 'jpeg', 'png', 'webp'],
    maxSize: 100 * 1024 * 1024 // 100MB
  }
};

/**
 * Validate file type and size
 * @param {Buffer} fileBuffer - File buffer
 * @param {string} subFolderName - Subfolder name to determine allowed types
 * @returns {Promise<Object>} File type information
 */
const validateFileType = async (fileBuffer, subFolderName) => {
  // Import file-type dynamically
  const { fileTypeFromBuffer } = await import('file-type');
  
  // Detect file type
  const type = await fileTypeFromBuffer(fileBuffer);
  if (!type) {
    throw new Error('No se pudo determinar el tipo de archivo. Asegúrate de subir un archivo válido.');
  }

  const { mime: contentType, ext: extension } = type;
  const allowedTypes = ALLOWED_FILE_TYPES[subFolderName];
  
  if (!allowedTypes) {
    throw new Error(`Tipo de archivo no soportado para ${subFolderName}`);
  }

  // Validate MIME type
  if (!allowedTypes.mimes.includes(contentType)) {
    throw new Error(`Tipo de archivo no permitido. Tipos permitidos: ${allowedTypes.extensions.join(', ')}`);
  }

  // Validate file size
  if (fileBuffer.length > allowedTypes.maxSize) {
    const maxSizeMB = Math.round(allowedTypes.maxSize / (1024 * 1024));
    throw new Error(`El archivo es demasiado grande. Tamaño máximo: ${maxSizeMB}MB`);
  }

  return { contentType, extension };
};

/**
 * Upload to AWS S3 Middleware
 *
 * @param {string} subFolderName - Name of subfolder where the file will be upload
 * @param {string} base64File - Base64 format of the file 
 * @param {string} name - Name of the file
 */
const uploadToS3 = async (subFolderName, base64File, name) => {
  try {
    const region = process.env.AWS_REGION || 'sa-east-1';

    if (isLocalStorage()) {
      if (!subFolderName || !base64File || !name) {
        throw new Error('subFolderName, base64File, and name are required parameters');
      }
      const fileBuffer = Buffer.from(base64File.replace(/^data:.+;base64,/, ''), 'base64');
      const { extension } = await validateFileType(fileBuffer, subFolderName);
      const safeName = String(name).replace(/[^a-zA-Z0-9_-]/g, '_');
      const fileName = `${safeName}-${Date.now()}.${extension}`;
      const folder = path.join(LOCAL_UPLOADS_DIR, subFolderName);
      await mkdir(folder, { recursive: true });
      await writeFile(path.join(folder, fileName), fileBuffer);
      // 127.0.0.1 y no "localhost": las validaciones isUrl de los modelos rechazan hosts sin dominio
      const base = (process.env.UPLOADS_PUBLIC_URL || `http://127.0.0.1:${process.env.PORT || 3001}`).replace(/\/$/, '');
      return `${base}/api/v${process.env.VERSION || '1'}/uploads/${subFolderName}/${fileName}`;
    }

    // Check if AWS is configured or if we're in test environment
    if (!s3Client || !process.env.AWS_BUCKET_NAME || process.env.NODE_ENV === 'test') {
      console.warn('AWS S3 not configured or in test environment, returning mock URL');
      return `https://test-bucket.s3.amazonaws.com/${subFolderName}/${name}-${Date.now()}.jpg`;
    }

    // Validate input parameters
    if (!subFolderName || !base64File || !name) {
      throw new Error('subFolderName, base64File, and name are required parameters');
    }

    // Convert Base64 to Buffer
    const base64Data = base64File.replace(/^data:.+;base64,/, "");
    console.log('Base64 length:', base64Data.length);
    const fileBuffer = Buffer.from(base64Data, 'base64');
    console.log('Buffer size:', fileBuffer.length);

    // Validate file type and size
    const { contentType, extension } = await validateFileType(fileBuffer, subFolderName);

    // S3 upload parameters
    const params = {
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: `hive/${subFolderName}/${name}-${Date.now()}.${extension}`,
      Body: fileBuffer,
      ContentType: contentType,
    };

    const command = new PutObjectCommand(params);
    await s3Client.send(command);

    const fileUrl = `https://${params.Bucket}.s3.${region}.amazonaws.com/${params.Key}`

    return fileUrl; // Retorna la url del archivo en S3
  } catch (error) {
    console.error("Error uploading file:", error);
    throw error; // Lanza el error para manejo externo
  }
};

export { validateFileType };
export default uploadToS3;