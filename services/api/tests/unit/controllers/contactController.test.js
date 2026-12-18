import { jest } from '@jest/globals';
import { createMockRequest, createMockResponse, expectStatus, expectJsonResponse } from '../../testHelpers.js';

// Mock del servicio
const mockContactService = {
  sendContactRequest: jest.fn(),
  getContactRequests: jest.fn(),
  updateContactRequestStatus: jest.fn(),
  cancelContactRequest: jest.fn(),
  getContacts: jest.fn(),
  removeContact: jest.fn(),
  getConnectionStatus: jest.fn(),
  getContactSuggestions: jest.fn(),
  getAvailableUsers: jest.fn(),
  getSuggestedAndAvailableUsers: jest.fn()
};

// Mock de los módulos
jest.unstable_mockModule('../../../src/app/services/contactService.js', () => ({
  default: mockContactService
}));

jest.unstable_mockModule('../../../src/app/utils/errorHandler.js', () => ({
  asyncHandler: (fn) => fn
}));

// Importar el controlador DESPUÉS de los mocks
const { default: contactController } = await import('../../../src/app/controllers/contactController.js');

describe('ContactController Unit Tests', () => {
  let req, res;

  beforeEach(() => {
    req = createMockRequest();
    res = createMockResponse();
    
    // Limpiar mocks
    jest.clearAllMocks();
  });

  describe('sendContactRequest', () => {
    it('should send contact request successfully', async () => {
      // Arrange
      const receiverId = 'receiver-id';
      const message = 'Hello, let\'s connect!';
      const mockRequest = { id: 'request-id', senderId: 'user-id', receiverId, message };
      
      req.params = { id: receiverId };
      req.body = { message };
      req.user = { userId: 'user-id' };
      mockContactService.sendContactRequest.mockResolvedValue(mockRequest);

      // Act
      await contactController.sendContactRequest(req, res);

      // Assert
      expect(mockContactService.sendContactRequest).toHaveBeenCalledWith('user-id', receiverId, message);
      expectStatus(res, 201);
      expectJsonResponse(res, mockRequest);
    });
  });

  describe('getContactRequests', () => {
    it('should get received contact requests', async () => {
      // Arrange
      const mockResult = { data: [], pagination: { page: 1, limit: 10 } };
      
      req.user = { userId: 'user-id' };
      req.query = { status: 'pending' };
      req.pagination = { page: 1, limit: 10 };
      req.path = '/contacts/requests/received';
      mockContactService.getContactRequests.mockResolvedValue(mockResult);

      // Act
      await contactController.getContactRequests(req, res);

      // Assert
      expect(mockContactService.getContactRequests).toHaveBeenCalledWith('user-id', 'received', 'pending', 1, 10);
      expectStatus(res, 200);
      expectJsonResponse(res, mockResult);
    });

    it('should get sent contact requests', async () => {
      // Arrange
      const mockResult = { data: [], pagination: { page: 1, limit: 10 } };
      
      req.user = { userId: 'user-id' };
      req.query = { status: 'pending' };
      req.pagination = { page: 1, limit: 10 };
      req.path = '/contacts/requests/sent';
      mockContactService.getContactRequests.mockResolvedValue(mockResult);

      // Act
      await contactController.getContactRequests(req, res);

      // Assert
      expect(mockContactService.getContactRequests).toHaveBeenCalledWith('user-id', 'sent', 'pending', 1, 10);
      expectStatus(res, 200);
      expectJsonResponse(res, mockResult);
    });
  });

  describe('updateContactRequestStatus', () => {
    it('should update contact request status successfully', async () => {
      // Arrange
      const requestId = 'request-id';
      const status = 'accepted';
      const mockRequest = { id: requestId, status };
      
      req.params = { id: requestId };
      req.body = { status };
      req.user = { userId: 'user-id' };
      mockContactService.updateContactRequestStatus.mockResolvedValue(mockRequest);

      // Act
      await contactController.updateContactRequestStatus(req, res);

      // Assert
      expect(mockContactService.updateContactRequestStatus).toHaveBeenCalledWith(requestId, 'user-id', status);
      expectStatus(res, 200);
      expectJsonResponse(res, mockRequest);
    });
  });

  describe('cancelContactRequest', () => {
    it('should cancel contact request successfully', async () => {
      // Arrange
      const requestId = 'request-id';
      const mockResult = { message: 'Request cancelled successfully' };
      
      req.params = { id: requestId };
      req.user = { userId: 'user-id' };
      mockContactService.cancelContactRequest.mockResolvedValue(mockResult);

      // Act
      await contactController.cancelContactRequest(req, res);

      // Assert
      expect(mockContactService.cancelContactRequest).toHaveBeenCalledWith(requestId, 'user-id');
      expectStatus(res, 200);
      expectJsonResponse(res, mockResult);
    });
  });

  describe('getContacts', () => {
    it('should get user contacts successfully', async () => {
      // Arrange
      const mockResult = { data: [], pagination: { page: 1, limit: 10 } };
      
      req.user = { userId: 'user-id' };
      req.pagination = { page: 1, limit: 10 };
      mockContactService.getContacts.mockResolvedValue(mockResult);

      // Act
      await contactController.getContacts(req, res);

      // Assert
      expect(mockContactService.getContacts).toHaveBeenCalledWith('user-id', 1, 10);
      expectStatus(res, 200);
      expectJsonResponse(res, mockResult);
    });
  });

  describe('removeContact', () => {
    it('should remove contact successfully', async () => {
      // Arrange
      const contactId = 'contact-id';
      const mockResult = { message: 'Contact removed successfully' };
      
      req.params = { id: contactId };
      req.user = { userId: 'user-id' };
      mockContactService.removeContact.mockResolvedValue(mockResult);

      // Act
      await contactController.removeContact(req, res);

      // Assert
      expect(mockContactService.removeContact).toHaveBeenCalledWith('user-id', contactId);
      expectStatus(res, 200);
      expectJsonResponse(res, mockResult);
    });
  });

  describe('getConnectionStatus', () => {
    it('should get connection status successfully', async () => {
      // Arrange
      const targetUserId = 'target-user-id';
      const mockStatus = { status: 'connected', connectedAt: '2024-01-01' };
      
      req.user = { userId: 'user-id' };
      req.params = { userId: targetUserId };
      mockContactService.getConnectionStatus.mockResolvedValue(mockStatus);

      // Act
      await contactController.getConnectionStatus(req, res);

      // Assert
      expect(mockContactService.getConnectionStatus).toHaveBeenCalledWith('user-id', targetUserId);
      expectStatus(res, 200);
      expectJsonResponse(res, mockStatus);
    });

    it('should return 400 for missing target user ID', async () => {
      // Arrange
      req.user = { userId: 'user-id' };
      req.params = {};

      // Act
      await contactController.getConnectionStatus(req, res);

      // Assert
      expectStatus(res, 400);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Bad Request',
        message: 'Target user ID is required'
      });
    });
  });

  describe('getContactSuggestions', () => {
    it('should get contact suggestions successfully', async () => {
      // Arrange
      const mockResult = { data: [], pagination: { page: 1, limit: 10 } };
      
      req.user = { userId: 'user-id' };
      req.pagination = { page: 1, limit: 10 };
      mockContactService.getContactSuggestions.mockResolvedValue(mockResult);

      // Act
      await contactController.getContactSuggestions(req, res);

      // Assert
      expect(mockContactService.getContactSuggestions).toHaveBeenCalledWith('user-id', 1, 10);
      expectStatus(res, 200);
      expectJsonResponse(res, mockResult);
    });
  });

  describe('getAvailableUsers', () => {
    it('should get available users successfully', async () => {
      // Arrange
      const mockResult = { data: [], pagination: { page: 1, limit: 10 } };
      
      req.user = { userId: 'user-id' };
      req.pagination = { page: 1, limit: 10 };
      mockContactService.getAvailableUsers.mockResolvedValue(mockResult);

      // Act
      await contactController.getAvailableUsers(req, res);

      // Assert
      expect(mockContactService.getAvailableUsers).toHaveBeenCalledWith('user-id', 1, 10);
      expectStatus(res, 200);
      expectJsonResponse(res, mockResult);
    });
  });

  describe('getDiscoverUsers', () => {
    it('should get discover users successfully', async () => {
      // Arrange
      const mockResult = { data: [], pagination: { page: 1, limit: 10 } };
      
      req.user = { userId: 'user-id' };
      req.pagination = { page: 1, limit: 10 };
      mockContactService.getSuggestedAndAvailableUsers.mockResolvedValue(mockResult);

      // Act
      await contactController.getDiscoverUsers(req, res);

      // Assert
      expect(mockContactService.getSuggestedAndAvailableUsers).toHaveBeenCalledWith('user-id', 1, 10);
      expectStatus(res, 200);
      expectJsonResponse(res, mockResult);
    });
  });
});