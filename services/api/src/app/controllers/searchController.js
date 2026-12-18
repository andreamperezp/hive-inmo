import searchService from '../services/searchService.js';
import { asyncHandler } from '../utils/errorHandler.js';

class SearchController {
    /**
     * GET /search - Búsqueda general (usuarios, posts, comunidades)
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    globalSearch = asyncHandler(async (req, res) => {
        const { q: query } = req.query;
        const currentUserId = req.user ? req.user.userId : null;
        
        const result = await searchService.globalSearch(query, currentUserId);
        
        res.json(result);
    });

    /**
     * GET /search/suggestions - Búsqueda rápida de sugerencias
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    searchSuggestions = asyncHandler(async (req, res) => {
        const { q: query } = req.query;
        const currentUserId = req.user ? req.user.userId : null;
        
        const result = await searchService.searchSuggestions(query, currentUserId);
        
        res.json(result);
    });
}

export default new SearchController();