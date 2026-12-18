import { asyncHandler } from '../utils/errorHandler.js';
import urlPreviewService from '../services/urlPreviewService.js';

class UrlPreviewController {
    /**
     * Obtener preview de URL
     * POST /url-preview
     */
    getPreview = asyncHandler(async (req, res) => {
        const { url } = req.body;

        if (!url) {
            return res.status(422).json({
                error: 'Validation Error',
                message: 'URL is required'
            });
        }

        const preview = await urlPreviewService.getUrlPreview(url);

        res.status(200).json(preview);
    });
}

export default new UrlPreviewController();
