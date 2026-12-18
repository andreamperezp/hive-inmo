import { Router } from 'express';
import pricingController from '../controllers/pricingController.js';
import { validatePriceCalculation, validatePriceUpdate } from '../validators/pricingValidators.js';
import { validateSuperAdminParam } from '../middlewares/adminAuth.js';

const router = Router();

// Endpoints públicos
router.post('/calculate', validatePriceCalculation, pricingController.calculatePrice);
router.get('/positions', pricingController.getPositionPrices);

// Endpoints de administración (solo super admin)
router.get('/admin/:adminId/positions', validateSuperAdminParam, pricingController.getAdminPositions);
router.patch('/admin/:adminId/positions/:position/price', validateSuperAdminParam, validatePriceUpdate, pricingController.updatePositionPrice);

export default router;