import contactService from '../services/contactService.js';
import { asyncHandler } from '../utils/errorHandler.js';

class ContactController {
    /**
     * POST /contacts/requests/:id - Send contact request
     */
    sendContactRequest = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const { message } = req.body;
        const senderId = req.user.userId;
        const receiverId = id;
        const request = await contactService.sendContactRequest(senderId, receiverId, message);
        
        res.status(201).json(request);
    });     

    /**
     * GET /contacts/requests/received | /contacts/requests/sent - Get contact requests
     */
    getContactRequests = asyncHandler(async (req, res) => {
        const userId = req.user.userId;
        const { status } = req.query;
        const { page, limit } = req.pagination;
        
        // Determinar tipo basado en la ruta
        const type = req.path.includes('/received') ? 'received' : 'sent';

        const result = await contactService.getContactRequests(userId, type, status, page, limit);
        res.status(200).json(result);
    });

    /**
     * PATCH /contacts/requests/:id - Update contact request status
     */
    updateContactRequestStatus = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const { status } = req.body;
        const userId = req.user.userId;

        const request = await contactService.updateContactRequestStatus(id, userId, status);
        
        res.status(200).json(request);
    });

    /**
     * DELETE /contacts/requests/:id - Cancel contact request
     */
    cancelContactRequest = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const userId = req.user.userId;

        const result = await contactService.cancelContactRequest(id, userId);
        res.status(200).json(result);
    });

    /**
     * GET /contacts - Get user contacts
     */
    getContacts = asyncHandler(async (req, res) => {
        const userId = req.user.userId;
        const { page, limit } = req.pagination;

        const result = await contactService.getContacts(userId, page, limit);
        res.status(200).json(result);
    });

    /**
     * DELETE /contacts/:id - Remove contact
     */
    removeContact = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const userId = req.user.userId;

        const result = await contactService.removeContact(userId, id);
        res.status(200).json(result);
    });

    /**
     * GET /contacts/status/:userId - Get connection status
     */
    getConnectionStatus = asyncHandler(async (req, res) => {
        const userId = req.user.userId;
        const { userId: targetUserId } = req.params;

        if (!targetUserId) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'Target user ID is required'
            });
        }

        const status = await contactService.getConnectionStatus(userId, targetUserId);
        res.status(200).json(status);
    });

    /**
     * GET /contacts/suggestions - Get contact suggestions
     */
    getContactSuggestions = asyncHandler(async (req, res) => {
        const userId = req.user.userId;
        const { page, limit } = req.pagination;

        const result = await contactService.getContactSuggestions(userId, page, limit);
        res.status(200).json(result);
    });

    /**
     * GET /contacts/available - Get available users
     */
    getAvailableUsers = asyncHandler(async (req, res) => {
        const userId = req.user.userId;
        const { page, limit } = req.pagination;

        const result = await contactService.getAvailableUsers(userId, page, limit);
        res.status(200).json(result);
    });

    /**
     * GET /contacts/discover - Get suggested and available users combined
     */
    getDiscoverUsers = asyncHandler(async (req, res) => {
        const userId = req.user.userId;
        const { page, limit } = req.pagination;

        const result = await contactService.getSuggestedAndAvailableUsers(userId, page, limit);
        res.status(200).json(result);
    });
}

export default new ContactController();