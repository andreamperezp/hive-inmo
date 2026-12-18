import { jest } from '@jest/globals';

// Mock de servicios
const mockAuthService = {
    refreshTokens: jest.fn()
};

// Mock de User model
const mockUser = {
    findByPk: jest.fn(),
    belongsTo: jest.fn(),
    hasOne: jest.fn()
};

const mockRole = {
    hasMany: jest.fn()
};

const mockBusinessProfile = {
    belongsTo: jest.fn()
};

const mockSequelize = {
    Sequelize: {
        DataTypes: {}
    }
};

// Mock de TOKEN_CONFIG
const mockTokenConfig = {
    ACCESS_TOKEN_EXPIRES_IN: '15m',
    REFRESH_TOKEN_EXPIRES_MS: 7 * 24 * 60 * 60 * 1000
};

// Mock de módulos
jest.unstable_mockModule('../../../src/app/services/authService.js', () => ({
    default: mockAuthService
}));

jest.unstable_mockModule('../../../src/database/connection.js', () => ({
    sequelize: mockSequelize
}));

jest.unstable_mockModule('../../../src/database/models/user.js', () => ({
    default: () => mockUser
}));

jest.unstable_mockModule('../../../src/database/models/role.js', () => ({
    default: () => mockRole
}));

jest.unstable_mockModule('../../../src/database/models/businessProfile.js', () => ({
    default: () => mockBusinessProfile
}));

jest.unstable_mockModule('../../../src/app/config/tokens.js', () => ({
    TOKEN_CONFIG: mockTokenConfig
}));

// Importar el controller después de los mocks
const { default: tokenController } = await import('../../../src/app/controllers/tokenController.js');

describe('TokenController Unit Tests', () => {
    let mockReq, mockRes;

    beforeEach(() => {
        jest.clearAllMocks();
        
        mockReq = {
            user: { userId: 'user-id' },
            cookies: {}
        };
        
        mockRes = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
            cookie: jest.fn()
        };
    });

    describe('verify', () => {
        it('should verify token and return user info for persona', async () => {
            // Arrange
            const mockUserData = {
                id: 'user-id',
                email: 'test@example.com',
                firstName: 'John',
                lastName: 'Doe',
                phone: '+1234567890',
                emailVerified: true,
                isActive: true,
                roleId: 1,
                province: 'Buenos Aires',
                city: 'CABA',
                industry: 'Technology',
                company: 'Tech Corp',
                industrialSectors: ['IT'],
                avatarUrl: 'https://example.com/avatar.jpg',
                role: { key: 'persona', name: 'Persona' },
                businessProfile: null
            };
            mockUser.findByPk.mockResolvedValue(mockUserData);

            // Act
            await tokenController.verify(mockReq, mockRes);

            // Assert
            expect(mockUser.findByPk).toHaveBeenCalledWith('user-id', expect.objectContaining({
                attributes: expect.arrayContaining(['id', 'email', 'firstName']),
                include: expect.arrayContaining([
                    expect.objectContaining({ as: 'role' }),
                    expect.objectContaining({ as: 'businessProfile' })
                ])
            }));
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith({
                user: expect.objectContaining({
                    id: 'user-id',
                    email: 'test@example.com',
                    firstName: 'John',
                    lastName: 'Doe',
                    roleKey: 'persona',
                    profile: {
                        province: 'Buenos Aires',
                        city: 'CABA',
                        industry: 'Technology',
                        company: 'Tech Corp',
                        industrialSectors: ['IT']
                    }
                })
            });
        });

        it('should verify token and return user info for empresa', async () => {
            // Arrange
            const mockUserData = {
                id: 'user-id',
                email: 'company@example.com',
                firstName: 'Company Name',
                lastName: null,
                role: { key: 'empresa', name: 'Empresa' },
                businessProfile: {
                    businessName: 'Company SA',
                    representative: 'John Smith',
                    province: 'Buenos Aires'
                }
            };
            mockUser.findByPk.mockResolvedValue(mockUserData);

            // Act
            await tokenController.verify(mockReq, mockRes);

            // Assert
            expect(mockRes.json).toHaveBeenCalledWith({
                user: expect.objectContaining({
                    roleKey: 'empresa',
                    profile: {
                        businessName: 'Company SA',
                        representative: 'John Smith',
                        province: 'Buenos Aires'
                    }
                })
            });
        });

        it('should return 404 when user not found', async () => {
            // Arrange
            mockUser.findByPk.mockResolvedValue(null);

            // Act
            await tokenController.verify(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(404);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Not Found',
                message: 'User not found'
            });
        });

        it('should handle server errors', async () => {
            // Arrange
            const error = new Error('Database error');
            mockUser.findByPk.mockRejectedValue(error);
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

            // Act
            await tokenController.verify(mockReq, mockRes);

            // Assert
            expect(consoleSpy).toHaveBeenCalledWith('Token verification error:', error);
            expect(mockRes.status).toHaveBeenCalledWith(500);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Internal Server Error',
                message: 'An error occurred during token verification'
            });

            consoleSpy.mockRestore();
        });
    });

    describe('refresh', () => {
        it('should refresh tokens successfully', async () => {
            // Arrange
            mockReq.cookies.refreshToken = 'old-refresh-token';
            const newTokens = {
                accessToken: 'new-access-token',
                refreshToken: 'new-refresh-token'
            };
            mockAuthService.refreshTokens.mockResolvedValue(newTokens);

            // Act
            await tokenController.refresh(mockReq, mockRes);

            // Assert
            expect(mockAuthService.refreshTokens).toHaveBeenCalledWith('old-refresh-token');
            expect(mockRes.cookie).toHaveBeenCalledWith('accessToken', 'new-access-token', expect.objectContaining({
                httpOnly: true,
                sameSite: 'strict'
            }));
            expect(mockRes.cookie).toHaveBeenCalledWith('refreshToken', 'new-refresh-token', expect.objectContaining({
                httpOnly: true,
                sameSite: 'strict',
                path: '/'
            }));
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith({
                message: 'Tokens refreshed successfully'
            });
        });

        it('should return 401 when refresh token is missing', async () => {
            // Arrange
            mockReq.cookies = {};

            // Act
            await tokenController.refresh(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(401);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Unauthorized',
                message: 'Refresh token required'
            });
        });

        it('should handle expired refresh token', async () => {
            // Arrange
            mockReq.cookies.refreshToken = 'expired-token';
            const error = new Error('Refresh token expired');
            mockAuthService.refreshTokens.mockRejectedValue(error);
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

            // Act
            await tokenController.refresh(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(401);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Unauthorized',
                message: 'Refresh token expired'
            });

            consoleSpy.mockRestore();
        });

        it('should handle invalid refresh token', async () => {
            // Arrange
            mockReq.cookies.refreshToken = 'invalid-token';
            const error = new Error('Invalid refresh token');
            mockAuthService.refreshTokens.mockRejectedValue(error);
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

            // Act
            await tokenController.refresh(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(401);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Unauthorized',
                message: 'Invalid refresh token'
            });

            consoleSpy.mockRestore();
        });

        it('should handle server errors', async () => {
            // Arrange
            mockReq.cookies.refreshToken = 'valid-token';
            const error = new Error('Database connection failed');
            mockAuthService.refreshTokens.mockRejectedValue(error);
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

            // Act
            await tokenController.refresh(mockReq, mockRes);

            // Assert
            expect(consoleSpy).toHaveBeenCalledWith('Token refresh error:', {
                message: 'Database connection failed',
                type: 'Error'
            });
            expect(mockRes.status).toHaveBeenCalledWith(500);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Internal Server Error',
                message: 'An error occurred during token refresh'
            });

            consoleSpy.mockRestore();
        });
    });
});