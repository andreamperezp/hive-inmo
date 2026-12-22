import { Router } from 'express';
import contactController from '../controllers/contactController.js';
import { authenticateToken, requireApproved } from '../middlewares/auth.js';
import { validateUUIDParam, validatePagination } from '../validators/paramValidators.js';
import { 
    validateContactRequest, 
    validateContactRequestStatus,
    validateContactRequestQuery 
} from '../validators/contactValidators.js';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticateToken);

// Contact Requests Routes
router.post('/requests/:id',
    requireApproved, 
    validateContactRequest, 
    contactController.sendContactRequest
);

router.get('/requests/received', 
    validatePagination,
    validateContactRequestQuery,
    contactController.getContactRequests
);

router.get('/requests/sent', 
    validatePagination,
    validateContactRequestQuery,
    contactController.getContactRequests
);

router.patch('/requests/:id',
    requireApproved, 
    validateUUIDParam('id'),
    validateContactRequestStatus,
    contactController.updateContactRequestStatus
);

router.delete('/requests/:id', 
    validateUUIDParam('id'),
    contactController.cancelContactRequest
);

// Contacts Routes
router.get('/', 
    validatePagination,
    contactController.getContacts
);

router.delete('/:id', 
    validateUUIDParam('id'),
    contactController.removeContact
);

// Connection Status Route
router.get('/status/:userId', 
    validateUUIDParam('userId'),
    contactController.getConnectionStatus
);

// Contact Suggestions Route
router.get('/suggestions', 
    validatePagination,
    contactController.getContactSuggestions
);

// Available Users Route
router.get('/available', 
    validatePagination,
    contactController.getAvailableUsers
);

// Discover Users Route (Suggestions + Available)
router.get('/discover', 
    validatePagination,
    contactController.getDiscoverUsers
);

export default router;