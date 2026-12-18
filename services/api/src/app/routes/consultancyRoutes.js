import { Router } from 'express';
import consultancyController from '../controllers/consultancyController.js';
import { validateConsultancyCreation } from '../validators/consultancyValidators.js';
import { validatePagination, validateUUIDParam } from '../validators/paramValidators.js';
import { authenticateToken, requireRole } from '../middlewares/auth.js';


const router = Router();

// POST /consultancy - Create new consultancy (all plans)
router.post('/', 
    authenticateToken,
    validateConsultancyCreation,
    consultancyController.createConsultancy
);

// GET /consultancy - Get all consultancies (with pagination) - Super Admin only
router.get('/',
    authenticateToken,
    requireRole(['super_admin']),
    validatePagination,
    consultancyController.getConsultancies
);

// GET /consultancy/:id - Get consultancy by ID - Super Admin only
router.get('/:id',
    authenticateToken,
    requireRole(['super_admin']),
    validateUUIDParam('id'),
    consultancyController.getConsultancyById
);

export default router;