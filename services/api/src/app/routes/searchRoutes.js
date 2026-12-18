import { Router } from 'express';
import searchController from '../controllers/searchController.js';
import { optionalAuth } from '../middlewares/auth.js';
import { validateGlobalSearch, validateSearchSuggestions } from '../validators/searchValidators.js';
import { validatePagination } from '../validators/paramValidators.js';

const router = Router();

// Búsqueda general
router.get('/', 
    optionalAuth, 
    validateGlobalSearch, 
    searchController.globalSearch
);

// Sugerencias de búsqueda
router.get('/suggestions', 
    optionalAuth, 
    validateSearchSuggestions, 
    searchController.searchSuggestions
);

export default router;