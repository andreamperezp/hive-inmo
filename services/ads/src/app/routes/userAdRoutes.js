import { Router } from 'express';
import userAdController from '../controllers/userAdController.js';
import { validateStatusFilter } from '../validators/pricingValidators.js';

const router = Router();

// Crear anuncio
router.post('/', userAdController.createAd);

// Listar mis anuncios (con filtros)
router.get('/', validateStatusFilter, userAdController.getMyAds);

// Obtener disponibilidad de fechas
router.get('/availability', userAdController.getDateAvailability);

// Obtener créditos disponibles
router.get('/credits', userAdController.getCredits);

// Obtener anuncio por ID
router.get('/:id', userAdController.getAdById);

// Actualizar anuncio
router.put('/:id', userAdController.updateAd);

// Cancelar anuncio
router.delete('/:id', userAdController.deleteAd);

// Estadísticas del anuncio
router.get('/:id/stats', userAdController.getAdStats);

export default router;