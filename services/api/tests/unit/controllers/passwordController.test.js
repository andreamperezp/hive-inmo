import { jest } from '@jest/globals';

// Mock de servicios
const mockTokenService = {
    getRecentPasswordResetAttempt: jest.fn(),
    createPasswordResetToken: jest.fn(),
    verifyAndConsumeToken: jest.fn()
};

const mockEmailService = {
    sendPasswordReset: jest.fn()
};

// Mock de User model
const mockUser = {
    findOne: jest.fn(),
    findByPk: jest.fn()
};

const mockSequelizeConstructor = jest.fn(() => mockUser);

// Mock de módulos
jest.unstable_mockModule('sequelize', () => ({
    Sequelize: mockSequelizeConstructor
}));

jest.unstable_mockModule('../../../src/database/config.js', () => ({
    default: {
        test: {
            database: 'test_db',
            username: 'test_user',
            password: 'test_pass'
        },
        development: {
            database: 'test_db',
            username: 'test_user',
            password: 'test_pass'
        }
    }
}));

jest.unstable_mockModule('../../../src/database/models/user.js', () => ({
    default: () => mockUser
}));

jest.unstable_mockModule('../../../src/app/services/tokenService.js', () => ({
    default: mockTokenService
}));

jest.unstable_mockModule('../../../src/app/services/emailService.js', () => ({
    default: mockEmailService
}));

// Importar el controller después de los mocks
const { default: passwordController } = await import('../../../src/app/controllers/passwordController.js');

describe('PasswordController Unit Tests', () => {
    let mockReq, mockRes;

    beforeEach(() => {
        jest.clearAllMocks();
        
        mockReq = {
            body: {}
        };
        
        mockRes = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
            send: jest.fn()
        };
    });

    describe('forgotPassword', () => {
        it('should send password reset email successfully', async () => {
            // Arrange
            mockReq.body = { email: 'test@example.com' };
            const mockUserRecord = { id: 'user-id', email: 'test@example.com' };
            mockUser.findOne.mockResolvedValue(mockUserRecord);
            mockTokenService.getRecentPasswordResetAttempt.mockResolvedValue(null);
            mockTokenService.createPasswordResetToken.mockResolvedValue('reset-token');
            mockEmailService.sendPasswordReset.mockResolvedValue();

            // Act
            await passwordController.forgotPassword(mockReq, mockRes);

            // Assert
            expect(mockUser.findOne).toHaveBeenCalledWith({ where: { email: 'test@example.com' } });
            expect(mockTokenService.createPasswordResetToken).toHaveBeenCalledWith('user-id');
            expect(mockEmailService.sendPasswordReset).toHaveBeenCalledWith('test@example.com', 'reset-token');
            expect(mockRes.status).toHaveBeenCalledWith(204);
            expect(mockRes.send).toHaveBeenCalled();
        });

        it('should return 400 when email is missing', async () => {
            // Arrange
            mockReq.body = {};

            // Act
            await passwordController.forgotPassword(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(400);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Bad Request',
                message: 'Email is required'
            });
        });

        it('should return 404 when user not found', async () => {
            // Arrange
            mockReq.body = { email: 'nonexistent@example.com' };
            mockUser.findOne.mockResolvedValue(null);

            // Act
            await passwordController.forgotPassword(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(404);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Email Not Found',
                message: 'No account found with this email address'
            });
        });

        it('should return 429 when recent attempt exists', async () => {
            // Arrange
            mockReq.body = { email: 'test@example.com' };
            const mockUserRecord = { id: 'user-id', email: 'test@example.com' };
            const recentAttempt = {
                created_at: new Date(Date.now() - 2 * 60 * 1000) // 2 minutes ago
            };
            mockUser.findOne.mockResolvedValue(mockUserRecord);
            mockTokenService.getRecentPasswordResetAttempt.mockResolvedValue(recentAttempt);

            // Act
            await passwordController.forgotPassword(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(429);
            expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
                error: 'Too Many Requests',
                message: expect.stringContaining('Please wait')
            }));
        });

        it('should normalize email to lowercase', async () => {
            // Arrange
            mockReq.body = { email: 'TEST@EXAMPLE.COM' };
            const mockUserRecord = { id: 'user-id', email: 'test@example.com' };
            mockUser.findOne.mockResolvedValue(mockUserRecord);
            mockTokenService.getRecentPasswordResetAttempt.mockResolvedValue(null);
            mockTokenService.createPasswordResetToken.mockResolvedValue('reset-token');

            // Act
            await passwordController.forgotPassword(mockReq, mockRes);

            // Assert
            expect(mockUser.findOne).toHaveBeenCalledWith({ where: { email: 'test@example.com' } });
        });

        it('should handle server errors', async () => {
            // Arrange
            mockReq.body = { email: 'test@example.com' };
            const error = new Error('Database error');
            mockUser.findOne.mockRejectedValue(error);
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

            // Act
            await passwordController.forgotPassword(mockReq, mockRes);

            // Assert
            expect(consoleSpy).toHaveBeenCalledWith('Forgot password error:', error);
            expect(mockRes.status).toHaveBeenCalledWith(500);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Internal Server Error',
                message: 'An error occurred processing your request'
            });

            consoleSpy.mockRestore();
        });
    });

    describe('resetPassword', () => {
        it('should reset password successfully', async () => {
            // Arrange
            mockReq.body = { token: 'valid-token', newPassword: 'newPassword123!' };
            const mockTokenRecord = { userId: 'user-id' };
            const mockUserRecord = { 
                id: 'user-id', 
                update: jest.fn().mockResolvedValue() 
            };
            mockTokenService.verifyAndConsumeToken.mockResolvedValue(mockTokenRecord);
            mockUser.findByPk.mockResolvedValue(mockUserRecord);

            // Act
            await passwordController.resetPassword(mockReq, mockRes);

            // Assert
            expect(mockTokenService.verifyAndConsumeToken).toHaveBeenCalledWith('valid-token', 'password_reset');
            expect(mockUser.findByPk).toHaveBeenCalledWith('user-id');
            expect(mockUserRecord.update).toHaveBeenCalledWith({ passwordHash: 'newPassword123!' });
            expect(mockRes.status).toHaveBeenCalledWith(204);
            expect(mockRes.send).toHaveBeenCalled();
        });

        it('should return 400 for invalid token', async () => {
            // Arrange
            mockReq.body = { token: 'invalid-token', newPassword: 'newPassword123!' };
            mockTokenService.verifyAndConsumeToken.mockResolvedValue(null);

            // Act
            await passwordController.resetPassword(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(400);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Invalid Token',
                message: 'Token is invalid or has expired'
            });
        });

        it('should return 400 when user not found', async () => {
            // Arrange
            mockReq.body = { token: 'valid-token', newPassword: 'newPassword123!' };
            const mockTokenRecord = { userId: 'nonexistent-user' };
            mockTokenService.verifyAndConsumeToken.mockResolvedValue(mockTokenRecord);
            mockUser.findByPk.mockResolvedValue(null);

            // Act
            await passwordController.resetPassword(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(400);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Invalid Token',
                message: 'Token is invalid'
            });
        });

        it('should handle server errors', async () => {
            // Arrange
            mockReq.body = { token: 'valid-token', newPassword: 'newPassword123!' };
            const error = new Error('Database error');
            mockTokenService.verifyAndConsumeToken.mockRejectedValue(error);
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

            // Act
            await passwordController.resetPassword(mockReq, mockRes);

            // Assert
            expect(consoleSpy).toHaveBeenCalledWith('Reset password error:', error);
            expect(mockRes.status).toHaveBeenCalledWith(500);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Internal Server Error',
                message: 'An error occurred processing your request'
            });

            consoleSpy.mockRestore();
        });
    });
});