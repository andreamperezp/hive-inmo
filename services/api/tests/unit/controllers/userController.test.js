import { jest } from '@jest/globals';
import { createMockRequest, createMockResponse, expectStatus, expectJsonResponse } from '../../testHelpers.js';

// Mock del servicio
const mockUserService = {
  findUsers: jest.fn(),
  getUserForChat: jest.fn()
};

// Mock de los módulos
jest.unstable_mockModule('../../../src/app/services/userService.js', () => ({
  default: mockUserService
}));

jest.unstable_mockModule('../../../src/app/utils/errorHandler.js', () => ({
  asyncHandler: (fn) => fn
}));

// Importar el controlador DESPUÉS de los mocks
const { default: userController } = await import('../../../src/app/controllers/userController.js');

describe('UserController Unit Tests', () => {
  let req, res;

  beforeEach(() => {
    req = createMockRequest();
    res = createMockResponse();
    
    // Limpiar mocks
    jest.clearAllMocks();
  });

  describe('getUsers', () => {
    it('should get users successfully', async () => {
      // Arrange
      const filters = { search: 'test', role: 'persona' };
      const mockResult = { 
        data: [{ id: 'user-1', firstName: 'Test' }], 
        pagination: { page: 1, limit: 10 } 
      };
      
      req.query = filters;
      mockUserService.findUsers.mockResolvedValue(mockResult);

      // Act
      await userController.getUsers(req, res);

      // Assert
      expect(mockUserService.findUsers).toHaveBeenCalledWith(filters);
      expectJsonResponse(res, mockResult);
    });

    it('should return 500 for service error', async () => {
      // Arrange
      req.query = {};
      mockUserService.findUsers.mockRejectedValue(new Error('Database error'));

      // Act
      await userController.getUsers(req, res);

      // Assert
      expectStatus(res, 500);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Internal Server Error',
        message: 'Failed to get users'
      });
    });
  });

  describe('getUserForChat', () => {
    it('should get user for chat successfully', async () => {
      // Arrange
      const security = 'chat-access-2024';
      const userId = 'user-id';
      const mockUser = { id: userId, firstName: 'Test', lastName: 'User' };
      
      req.query = { security, id: userId };
      mockUserService.getUserForChat.mockResolvedValue(mockUser);

      // Act
      await userController.getUserForChat(req, res);

      // Assert
      expect(mockUserService.getUserForChat).toHaveBeenCalledWith(security, userId);
      expectStatus(res, 200);
      expect(res.json).toHaveBeenCalledWith({
        message: 'User retrieved successfully',
        user: mockUser
      });
    });

    it('should return 400 for missing security parameter', async () => {
      // Arrange
      req.query = { id: 'user-id' };

      // Act
      await userController.getUserForChat(req, res);

      // Assert
      expectStatus(res, 400);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Bad Request',
        message: 'Security parameter is required'
      });
    });

    it('should return 400 for missing user ID', async () => {
      // Arrange
      req.query = { security: 'chat-access-2024' };

      // Act
      await userController.getUserForChat(req, res);

      // Assert
      expectStatus(res, 400);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Bad Request',
        message: 'User ID is required'
      });
    });

    it('should handle service errors', async () => {
      // Arrange
      req.query = { security: 'chat-access-2024', id: 'user-id' };
      mockUserService.getUserForChat.mockRejectedValue(new Error('User not found'));

      // Act & Assert
      await expect(userController.getUserForChat(req, res)).rejects.toThrow('User not found');
    });
  });
});