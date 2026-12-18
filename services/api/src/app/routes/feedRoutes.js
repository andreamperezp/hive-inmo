import { Router } from 'express';
import postController from '../controllers/postController.js';
import searchController from '../controllers/searchController.js';
import { optionalAuth } from '../middlewares/auth.js';
import { validateGlobalSearch } from '../validators/searchValidators.js';

const router = Router();

// Feed
router.get('/', optionalAuth, postController.getFeed);
router.get('/:id', optionalAuth, postController.getUserFeed);

// Búsqueda general
router.get('/search', 
    optionalAuth, 
    validateGlobalSearch, 
    searchController.globalSearch
);

export default router;