import { jest } from '@jest/globals';

// Mock de servicios
const mockTokenService = {
    verifyAndConsumeToken: jest.fn()
};

// Mock de User model
const mockUser = {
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

// Importar el controller después de los mocks
const { default: verificationController } = await import('../../../src/app/controllers/verificationController.js');

describe('VerificationController Unit Tests', () => {
    let mockReq, mockRes;

    beforeEach(() => {
        jest.clearAllMocks();
        
        mockReq = {
            body: {}
        };
        
        mockRes = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };
    });

    describe('verifyEmail', () => {
        it('should verify email successfully', async () => {
            // Arrange
            mockReq.body = { token: 'valid-verification-token' };
            const mockTokenRecord = { userId: 'user-id' };
            const mockUserRecord = { 
                id: 'user-id', 
                emailVerified: false,
                update: jest.fn().mockResolvedValue() 
            };
            mockTokenService.verifyAndConsumeToken.mockResolvedValue(mockTokenRecord);
            mockUser.findByPk.mockResolvedValue(mockUserRecord);

            // Act
            await verificationController.verifyEmail(mockReq, mockRes);

            // Assert
            expect(mockTokenService.verifyAndConsumeToken).toHaveBeenCalledWith('valid-verification-token', 'email_verification');
            expect(mockUser.findByPk).toHaveBeenCalledWith('user-id');
            expect(mockUserRecord.update).toHaveBeenCalledWith({ emailVerified: true });
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith({
                message: 'Email verified successfully',
                emailVerified: true
            });
        });

        it('should return 400 for invalid token', async () => {
            // Arrange
            mockReq.body = { token: 'invalid-token' };
            mockTokenService.verifyAndConsumeToken.mockResolvedValue(null);

            // Act
            await verificationController.verifyEmail(mockReq, mockRes);

            // Assert
            expect(mockTokenService.verifyAndConsumeToken).toHaveBeenCalledWith('invalid-token', 'email_verification');
            expect(mockRes.status).toHaveBeenCalledWith(400);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Invalid Token',
                message: 'Token is invalid or has expired'
            });
        });

        it('should return 400 when user not found', async () => {
            // Arrange
            mockReq.body = { token: 'valid-token' };
            const mockTokenRecord = { userId: 'nonexistent-user' };
            mockTokenService.verifyAndConsumeToken.mockResolvedValue(mockTokenRecord);
            mockUser.findByPk.mockResolvedValue(null);

            // Act
            await verificationController.verifyEmail(mockReq, mockRes);

            // Assert
            expect(mockUser.findByPk).toHaveBeenCalledWith('nonexistent-user');
            expect(mockRes.status).toHaveBeenCalledWith(400);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Invalid Token',
                message: 'Token is invalid'
            });
        });

        it('should handle server errors', async () => {
            // Arrange
            mockReq.body = { token: 'valid-token' };
            const error = new Error('Database error');
            mockTokenService.verifyAndConsumeToken.mockRejectedValue(error);
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

            // Act
            await verificationController.verifyEmail(mockReq, mockRes);

            // Assert
            expect(consoleSpy).toHaveBeenCalledWith('Email verification error:', error);
            expect(mockRes.status).toHaveBeenCalledWith(500);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Internal Server Error',
                message: 'An error occurred during verification'
            });

            consoleSpy.mockRestore();
        });

        it('should handle token service errors', async () => {
            // Arrange
            mockReq.body = { token: 'expired-token' };
            const mockTokenRecord = { userId: 'user-id' };
            const mockUserRecord = { 
                id: 'user-id',
                update: jest.fn().mockRejectedValue(new Error('Update failed'))
            };
            mockTokenService.verifyAndConsumeToken.mockResolvedValue(mockTokenRecord);
            mockUser.findByPk.mockResolvedValue(mockUserRecord);
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

            // Act
            await verificationController.verifyEmail(mockReq, mockRes);

            // Assert
            expect(consoleSpy).toHaveBeenCalledWith('Email verification error:', expect.any(Error));
            expect(mockRes.status).toHaveBeenCalledWith(500);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Internal Server Error',
                message: 'An error occurred during verification'
            });

            consoleSpy.mockRestore();
        });
    });
});