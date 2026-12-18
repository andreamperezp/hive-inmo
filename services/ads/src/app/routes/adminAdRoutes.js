import { Router } from 'express';
import adminAdController from '../controllers/adminAdController.js';
import { validateSuperAdminParam } from '../middlewares/adminAuth.js';
import { validateStatusFilter } from '../validators/pricingValidators.js';

const router = Router();

// Todas las rutas requieren adminId como parámetro
router.use('/:adminId/*', validateSuperAdminParam);

// Listar todos los anuncios
router.get('/:adminId', validateStatusFilter, adminAdController.getAllAds);



// Actualizar estado de pago
router.patch('/:adminId/ads/:id/payment', adminAdController.updatePaymentStatus);

// Eliminar anuncio
router.delete('/:adminId/ads/:id', adminAdController.deleteAd);

// Resetear slots del día
router.post('/:adminId/slots/reset-daily', adminAdController.resetDailySlots);

// Dashboard de estadísticas
router.get('/:adminId/dashboard', adminAdController.getDashboard);

export default router;