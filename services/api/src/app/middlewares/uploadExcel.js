import multer from 'multer';

// Configuración de multer para archivos Excel en memoria
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
    // Aceptar archivos Excel
    const allowedMimes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
        'application/vnd.ms-excel', // .xls
        'application/octet-stream' // algunos navegadores envían este mime
    ];

    const allowedExtensions = ['.xlsx', '.xls'];
    const fileExtension = file.originalname.toLowerCase().slice(file.originalname.lastIndexOf('.'));

    if (allowedMimes.includes(file.mimetype) || allowedExtensions.includes(fileExtension)) {
        cb(null, true);
    } else {
        cb(new Error('Solo se permiten archivos Excel (.xlsx, .xls)'), false);
    }
};

const uploadExcel = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 100 * 1024 * 1024, // 100MB máximo
        files: 1
    }
});

export const uploadExcelMiddleware = uploadExcel.single('file');

export default uploadExcel;
