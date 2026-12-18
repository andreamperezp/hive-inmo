import { Router } from 'express';
import urlPreviewController from '../controllers/urlPreviewController.js';
import { authenticateToken } from '../middlewares/auth.js';

const router = Router();

// POST /url-preview - Obtener preview de URL (requiere autenticación)
router.post('/', authenticateToken, urlPreviewController.getPreview);

export default router;
