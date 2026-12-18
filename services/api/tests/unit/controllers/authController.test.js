import { jest } from '@jest/globals';
import { createMockRequest, createMockResponse, expectStatus, expectJsonResponse } from '../../testHelpers.js';

// Mock completo de los servicios ANTES de importar el controlador
const mockAuthService = {
  register: jest.fn(),
  login: jest.fn(),
  revokeAllRefreshTokens: jest.fn(),
  resendVerificationEmail: jest.fn()
};

const mockGoogleAuthService = {
  authenticateWithGoogle: jest.fn()
};

// Mock de los módulos
jest.unstable_mockModule('../../../src/app/services/authService.js', () => ({
  default: mockAuthService
}));

jest.unstable_mockModule('../../../src/app/services/googleAuthService.js', () => ({
  default: mockGoogleAuthService
}));

// Importar el controlador DESPUÉS de los mocks
const { default: authController } = await import('../../../src/app/controllers/authController.js');

describe('AuthController Unit Tests', () => {
  let req, res;

  beforeEach(() => {
    req = createMockRequest();
    res = createMockResponse();
    
    // Limpiar mocks
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should register user successfully', async () => {
      // Arrange
      const userData = { email: 'test@example.com', password: 'Password123!' };
      const mockUser = { id: 'user-id', email: 'test@example.com' };
      
      req.body = userData;
      mockAuthService.register.mockResolvedValue(mockUser);

      // Act
      await authController.register(req, res);

      // Assert
      expect(mockAuthService.register).toHaveBeenCalledWith(userData);
      expectStatus(res, 201);
      expectJsonResponse(res, mockUser);
    });

    it('should return 409 for duplicate email', async () => {
      // Arrange
      req.body = { email: 'test@example.com', password: 'Password123!' };
      
      // Mock para que rechace con el error específico
      mockAuthService.register.mockRejectedValue(new Error('Email already exists'));

      // Act
      await authController.register(req, res);

      // Assert
      expectStatus(res, 409);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Conflict',
        message: 'Email already exists'
      });
    });

    it('should return 422 for validation errors', async () => {
      // Arrange
      req.body = { email: 'invalid-email' };
      mockAuthService.register.mockRejectedValueOnce(new Error('Invalid email format'));

      // Act
      await authController.register(req, res);

      // Assert
      expectStatus(res, 422);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Validation Error',
        message: 'Invalid email format'
      });
    });

    it('should return 500 for unexpected errors', async () => {
      // Arrange
      req.body = { email: 'test@example.com', password: 'Password123!' };
      mockAuthService.register.mockRejectedValueOnce(new Error('Database connection failed'));

      // Act
      await authController.register(req, res);

      // Assert
      expectStatus(res, 500);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Internal Server Error',
        message: 'An error occurred during registration'
      });
    });
  });

  describe('login', () => {
    it('should login user successfully', async () => {
      // Arrange
      const loginData = { email: 'test@example.com', password: 'Password123!' };
      const mockUserData = { user: { id: 'user-id', email: 'test@example.com' } };
      
      req.body = loginData;
      mockAuthService.login.mockResolvedValue(mockUserData);

      // Act
      await authController.login(req, res);

      // Assert
      expect(mockAuthService.login).toHaveBeenCalledWith(loginData, res);
      expectStatus(res, 200);
      expectJsonResponse(res, mockUserData);
    });

    it('should return 401 for invalid credentials', async () => {
      // Arrange
      req.body = { email: 'test@example.com', password: 'wrongpassword' };
      mockAuthService.login.mockRejectedValueOnce(new Error('Invalid credentials'));

      // Act
      await authController.login(req, res);

      // Assert
      expectStatus(res, 401);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Unauthorized',
        message: 'Invalid email or password'
      });
    });

    it('should return 403 for inactive account', async () => {
      // Arrange
      req.body = { email: 'test@example.com', password: 'Password123!' };
      mockAuthService.login.mockRejectedValueOnce(new Error('Account is blocked'));

      // Act
      await authController.login(req, res);

      // Assert
      expectStatus(res, 403);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Forbidden',
        message: 'Account is blocked'
      });
    });
  });

  describe('logout', () => {
    it('should logout user successfully', async () => {
      // Arrange
      req.user = { userId: 'user-id' };
      mockAuthService.revokeAllRefreshTokens.mockResolvedValue();

      // Act
      await authController.logout(req, res);

      // Assert
      expect(mockAuthService.revokeAllRefreshTokens).toHaveBeenCalledWith('user-id');
      expect(res.clearCookie).toHaveBeenCalledTimes(2);
      expectStatus(res, 200);
      expectJsonResponse(res, { message: 'Logout successful' });
    });

    it('should return 401 for unauthenticated user', async () => {
      // Arrange
      req.user = null;

      // Act
      await authController.logout(req, res);

      // Assert
      expectStatus(res, 401);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Unauthorized',
        message: 'User not authenticated'
      });
    });
  });

  describe('googleAuth', () => {
    it('should authenticate with Google successfully', async () => {
      // Arrange
      const idToken = 'valid-google-token';
      const mockLoginData = { user: { id: 'user-id', email: 'test@gmail.com' } };
      
      req.body = { idToken };
      mockGoogleAuthService.authenticateWithGoogle.mockResolvedValue(mockLoginData);

      // Act
      await authController.googleAuth(req, res);

      // Assert
      expect(mockGoogleAuthService.authenticateWithGoogle).toHaveBeenCalledWith(idToken, res);
      expectStatus(res, 200);
      expectJsonResponse(res, mockLoginData);
    });

    it('should return 401 for invalid Google token', async () => {
      // Arrange
      req.body = { idToken: 'invalid-token' };
      mockGoogleAuthService.authenticateWithGoogle.mockRejectedValueOnce(new Error('Invalid token'));

      // Act
      await authController.googleAuth(req, res);

      // Assert
      expectStatus(res, 401);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Unauthorized',
        message: 'Invalid Google token'
      });
    });
  });

  describe('resendVerification', () => {
    it('should resend verification email successfully', async () => {
      // Arrange
      req.body = { permanentToken: 'valid-token' };
      mockAuthService.resendVerificationEmail.mockResolvedValue();

      // Act
      await authController.resendVerification(req, res);

      // Assert
      expect(mockAuthService.resendVerificationEmail).toHaveBeenCalledWith('valid-token');
      expectStatus(res, 200);
      expectJsonResponse(res, { message: 'Verification email sent' });
    });

    it('should return 404 for invalid token', async () => {
      // Arrange
      req.body = { permanentToken: 'invalid-token' };
      mockAuthService.resendVerificationEmail.mockRejectedValueOnce(new Error('Invalid token'));

      // Act
      await authController.resendVerification(req, res);

      // Assert
      expectStatus(res, 404);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Not Found',
        message: 'Invalid token or user not found'
      });
    });

    it('should return 409 for already verified email', async () => {
      // Arrange
      req.body = { permanentToken: 'valid-token' };
      mockAuthService.resendVerificationEmail.mockRejectedValueOnce(new Error('Email already verified'));

      // Act
      await authController.resendVerification(req, res);

      // Assert
      expectStatus(res, 409);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Conflict',
        message: 'Email already verified'
      });
    });
  });
});