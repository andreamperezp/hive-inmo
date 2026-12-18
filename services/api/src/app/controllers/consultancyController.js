import consultancyService from '../services/consultancyService.js';
import { asyncHandler } from '../utils/errorHandler.js';

class ConsultancyController {
    /**
     * POST /consultoria - Crear nueva consultoría
     */
    createConsultancy = asyncHandler(async (req, res) => {
        const userId = req.user.userId;
        const consultancy = await consultancyService.createConsultancy(req.body, userId);
        res.status(201).json(consultancy);
    });

    /**
     * GET /consultoria - Obtener todas las consultorías
     */
    getConsultancies = asyncHandler(async (req, res) => {
        const { page, limit } = req.pagination;
        const result = await consultancyService.getConsultancies(page, limit);
        res.status(200).json(result);
    });

    /**
     * GET /consultoria/:id - Obtener consultoría por ID
     */
    getConsultancyById = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const consultancy = await consultancyService.getConsultancyById(id);
        res.status(200).json(consultancy);
    });
}

export default new ConsultancyController();