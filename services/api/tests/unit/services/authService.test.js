import { jest } from '@jest/globals';

// Mock de todas las dependencias
const mockDbManager = {
    models: {
        User: {
            findOne: jest.fn(),
            create: jest.fn(),
            scope: jest.fn()
        },
        Role: {
            findOne: jest.fn()
        },
        BusinessProfile: {},
        RefreshToken: {
            findOne: jest.fn(),
            create: jest.fn(),
            update: jest.fn()
        }
    }
};

const mockTokenService = {
    createEmailVerificationToken: jest.fn(),
    createPermanentEmailToken: jest.fn(),
    verifyPermanentEmailToken: jest.fn()
};

const mockEmailService = {
    sendEmailVerification: jest.fn(),
    sendWelcomeEmail: jest.fn(),
    sendWelcomeAndVerification: jest.fn()
};

const mockProfileService = {
    createProfile: jest.fn()
};

const mockUploadToS3 = jest.fn();

const mockBcrypt = {
    hash: jest.fn(),
    compare: jest.fn()
};

const mockJwt = {
    sign: jest.fn(),
    verify: jest.fn()
};

const mockUuidv4 = jest.fn();

// Mock de módulos
jest.unstable_mockModule('../../../src/database/manager.js', () => ({
    default: mockDbManager
}));

jest.unstable_mockModule('../../../src/app/services/tokenService.js', () => ({
    default: mockTokenService
}));

jest.unstable_mockModule('../../../src/app/services/emailService.js', () => ({
    default: mockEmailService
}));

jest.unstable_mockModule('../../../src/app/services/profileService.js', () => ({
    default: mockProfileService
}));

jest.unstable_mockModule('../../../src/app/middlewares/uploadToS3.js', () => ({
    default: mockUploadToS3
}));

jest.unstable_mockModule('bcrypt', () => ({
    default: mockBcrypt,
    ...mockBcrypt
}));
jest.unstable_mockModule('jsonwebtoken', () => ({
    default: mockJwt,
    ...mockJwt
}));
jest.unstable_mockModule('uuid', () => ({
    v4: mockUuidv4
}));

jest.unstable_mockModule('../../../src/app/config/tokens.js', () => ({
    TOKEN_CONFIG: {
        ACCESS_TOKEN_SECRET: 'test-secret',
        REFRESH_TOKEN_SECRET: 'test-refresh-secret',
        ACCESS_TOKEN_EXPIRES_IN: '15m',
        REFRESH_TOKEN_EXPIRES_IN: '7d',
        REFRESH_TOKEN_EXPIRES_MS: 7 * 24 * 60 * 60 * 1000
    }
}));

jest.unstable_mockModule('../../../src/app/utils/responseFormatter.js', () => ({
    formatUserResponse: jest.fn((user) => ({ id: user.id, email: user.email })),
    formatRegisterResponse: jest.fn((user, role) => ({ id: user.id, email: user.email, role: role.key }))
}));

// Importar el service después de los mocks
const { default: authService } = await import('../../../src/app/services/authService.js');

describe('AuthService Unit Tests', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        process.env.NODE_ENV = 'test';
    });

    describe('register', () => {
        const mockRole = { id: 1, key: 'persona' };
        const mockUser = { id: 'user-id', email: 'test@example.com', firstName: 'John', lastName: 'Doe' };

        beforeEach(() => {
            mockDbManager.models.Role.findOne.mockResolvedValue(mockRole);
            mockTokenService.createEmailVerificationToken.mockResolvedValue('verification-token');
            mockTokenService.createPermanentEmailToken.mockResolvedValue('permanent-token');
            mockEmailService.sendEmailVerification.mockResolvedValue();
            mockEmailService.sendWelcomeEmail.mockResolvedValue();
            mockEmailService.sendWelcomeAndVerification.mockResolvedValue();
        });

        it('should register persona user successfully', async () => {
            // Arrange
            const userData = {
                email: 'Test@Example.com',
                password: 'Password123!',
                firstName: 'John',
                lastName: 'Doe',
                roleKey: 'persona'
            };

            mockDbManager.models.User.findOne.mockResolvedValue(null);
            mockDbManager.models.User.create.mockResolvedValue(mockUser);

            // Act
            const result = await authService.register(userData);

            // Assert
            expect(mockDbManager.models.User.findOne).toHaveBeenCalledWith({
                where: { email: 'test@example.com' }
            });
            expect(mockDbManager.models.Role.findOne).toHaveBeenCalledWith({
                where: { key: 'persona' }
            });
            expect(mockDbManager.models.User.create).toHaveBeenCalledWith({
                email: 'test@example.com',
                passwordHash: 'Password123!',
                firstName: 'John',
                lastName: 'Doe',
                phone: undefined,
                province: undefined,
                city: undefined,
                industry: undefined,
                company: undefined,
                bio: undefined,
                industrialSectors: undefined,
                roleId: 1,
                emailVerified: true,
                isActive: true
            });
            expect(result).toEqual({ id: 'user-id', email: 'test@example.com', role: 'persona' });
        });

        it('should register business user successfully', async () => {
            // Arrange
            const userData = {
                email: 'business@example.com',
                password: 'Password123!',
                businessName: 'Test Company',
                representative: 'John Doe',
                province: 'Buenos Aires',
                locality: 'CABA',
                address: 'Test Address',
                industry: 'Technology',
                roleKey: 'empresa'
            };

            mockDbManager.models.User.findOne.mockResolvedValue(null);
            mockDbManager.models.User.create.mockResolvedValue({ ...mockUser, firstName: 'Test Company' });
            mockProfileService.createProfile.mockResolvedValue();

            // Act
            const result = await authService.register(userData);

            // Assert
            expect(mockDbManager.models.User.create).toHaveBeenCalledWith({
                email: 'business@example.com',
                passwordHash: 'Password123!',
                phone: undefined,
                firstName: 'Test Company',
                province: 'Buenos Aires',
                industry: 'Technology',
                industrialSectors: undefined,
                bio: undefined,
                roleId: 1,
                emailVerified: true,
                isActive: true
            });
            expect(mockProfileService.createProfile).toHaveBeenCalled();
        });

        it('should throw error for existing email', async () => {
            // Arrange
            const userData = { email: 'existing@example.com', password: 'Password123!' };
            mockDbManager.models.User.findOne.mockResolvedValue(mockUser);

            // Act & Assert
            await expect(authService.register(userData)).rejects.toThrow('Email already exists');
        });

        it('should throw error for invalid role', async () => {
            // Arrange
            const userData = { email: 'test@example.com', password: 'Password123!', roleKey: 'invalid' };
            mockDbManager.models.User.findOne.mockResolvedValue(null);
            mockDbManager.models.Role.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(authService.register(userData)).rejects.toThrow('Invalid role');
        });

        it('should throw error for missing persona fields', async () => {
            // Arrange
            const userData = { email: 'test@example.com', password: 'Password123!', roleKey: 'persona' };
            mockDbManager.models.User.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(authService.register(userData)).rejects.toThrow('Missing required fields for persona role');
        });

        it('should throw error for missing business fields', async () => {
            // Arrange
            const userData = { 
                email: 'test@example.com', 
                password: 'Password123!', 
                roleKey: 'empresa',
                businessName: 'Test Company'
            };
            mockDbManager.models.User.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(authService.register(userData)).rejects.toThrow('Missing required fields for business role');
        });
    });

    describe('login', () => {
        const mockUser = {
            id: 'user-id',
            email: 'test@example.com',
            isActive: true,
            emailVerified: true,
            checkPassword: jest.fn(),
            role: { key: 'persona', name: 'Persona' },
            businessProfile: null
        };

        const mockRes = {
            cookie: jest.fn()
        };

        beforeEach(() => {
            mockDbManager.models.User.scope.mockReturnValue({
                findOne: jest.fn().mockResolvedValue(mockUser)
            });
            mockUser.checkPassword.mockResolvedValue(true);
            mockJwt.sign.mockReturnValue('mock-token');
            mockUuidv4.mockReturnValue('mock-jti');
            mockDbManager.models.RefreshToken.create.mockResolvedValue();
        });

        it('should login user successfully', async () => {
            // Arrange
            const loginData = { email: 'Test@Example.com', password: 'Password123!' };

            // Act
            const result = await authService.login(loginData, mockRes);

            // Assert
            expect(mockDbManager.models.User.scope).toHaveBeenCalledWith('withPassword');
            expect(mockUser.checkPassword).toHaveBeenCalledWith('Password123!');
            expect(mockRes.cookie).toHaveBeenCalledTimes(2);
            expect(result).toHaveProperty('user');
        });

        it('should throw error for invalid credentials', async () => {
            // Arrange
            const loginData = { email: 'test@example.com', password: 'wrongpassword' };
            mockUser.checkPassword.mockResolvedValue(false);

            // Act & Assert
            await expect(authService.login(loginData, mockRes)).rejects.toThrow('Invalid credentials');
        });

        it('should throw error for inactive account', async () => {
            // Arrange
            const loginData = { email: 'test@example.com', password: 'Password123!' };
            mockUser.isActive = false;

            // Act & Assert
            await expect(authService.login(loginData, mockRes)).rejects.toThrow('Account is blocked');
        });

        it('should throw error for unverified email', async () => {
            // Arrange
            const loginData = { email: 'test@example.com', password: 'Password123!' };
            mockUser.isActive = true; // Ensure user is active
            mockUser.emailVerified = false;
            mockTokenService.createEmailVerificationToken.mockResolvedValue('token');
            mockTokenService.createPermanentEmailToken.mockResolvedValue('permanent-token');
            mockEmailService.sendEmailVerification.mockResolvedValue();

            // Act & Assert
            await expect(authService.login(loginData, mockRes)).rejects.toThrow('Email not verified');
        });

        it('should throw error for user not found', async () => {
            // Arrange
            const loginData = { email: 'notfound@example.com', password: 'Password123!' };
            mockDbManager.models.User.scope.mockReturnValue({
                findOne: jest.fn().mockResolvedValue(null)
            });

            // Act & Assert
            await expect(authService.login(loginData, mockRes)).rejects.toThrow('Invalid credentials');
        });
    });

    describe('refreshTokens', () => {
        const mockStoredToken = {
            jti: 'mock-jti',
            isRevoked: false,
            expiresAt: new Date(Date.now() + 1000000),
            validateToken: jest.fn(),
            update: jest.fn(),
            user: {
                id: 'user-id',
                isActive: true,
                role: { key: 'persona' }
            }
        };

        beforeEach(() => {
            mockJwt.verify.mockReturnValue({ jti: 'mock-jti', userId: 'user-id' });
            mockDbManager.models.RefreshToken.findOne.mockResolvedValue(mockStoredToken);
            mockStoredToken.validateToken.mockResolvedValue(true);
            mockStoredToken.update.mockResolvedValue();
            mockJwt.sign.mockReturnValue('new-token');
            mockUuidv4.mockReturnValue('new-jti');
            mockDbManager.models.RefreshToken.create.mockResolvedValue();
        });

        it('should refresh tokens successfully', async () => {
            // Arrange
            const oldRefreshToken = 'old-refresh-token';

            // Act
            const result = await authService.refreshTokens(oldRefreshToken);

            // Assert
            expect(mockJwt.verify).toHaveBeenCalledWith(oldRefreshToken, 'test-refresh-secret');
            expect(mockStoredToken.validateToken).toHaveBeenCalledWith(oldRefreshToken);
            expect(mockStoredToken.update).toHaveBeenCalledWith({ isRevoked: true });
            expect(result).toHaveProperty('accessToken');
            expect(result).toHaveProperty('refreshToken');
            expect(result).toHaveProperty('user');
        });

        it('should throw error for invalid token', async () => {
            // Arrange
            const oldRefreshToken = 'invalid-token';
            mockDbManager.models.RefreshToken.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(authService.refreshTokens(oldRefreshToken)).rejects.toThrow('Invalid refresh token');
        });

        it('should throw error for expired token', async () => {
            // Arrange
            const oldRefreshToken = 'expired-token';
            mockStoredToken.expiresAt = new Date(Date.now() - 1000);

            // Act & Assert
            await expect(authService.refreshTokens(oldRefreshToken)).rejects.toThrow('Token expired or account inactive');
        });
    });

    describe('resendVerificationEmail', () => {
        const mockUser = { id: 'user-id', email: 'test@example.com', emailVerified: false };

        beforeEach(() => {
            mockTokenService.verifyPermanentEmailToken.mockResolvedValue({ email: 'test@example.com' });
            mockDbManager.models.User.findOne.mockResolvedValue(mockUser);
            mockTokenService.createEmailVerificationToken.mockResolvedValue('verification-token');
            mockTokenService.createPermanentEmailToken.mockResolvedValue('permanent-token');
            mockEmailService.sendEmailVerification.mockResolvedValue();
        });

        it('should resend verification email successfully', async () => {
            // Arrange
            const permanentToken = 'valid-permanent-token';

            // Act
            const result = await authService.resendVerificationEmail(permanentToken);

            // Assert
            expect(mockTokenService.verifyPermanentEmailToken).toHaveBeenCalledWith(permanentToken);
            expect(mockDbManager.models.User.findOne).toHaveBeenCalledWith({
                where: { email: 'test@example.com' }
            });
            expect(mockEmailService.sendEmailVerification).toHaveBeenCalled();
            expect(result).toBe('test@example.com');
        });

        it('should throw error for invalid token', async () => {
            // Arrange
            const permanentToken = 'invalid-token';
            mockTokenService.verifyPermanentEmailToken.mockResolvedValue(null);

            // Act & Assert
            await expect(authService.resendVerificationEmail(permanentToken)).rejects.toThrow('Invalid token');
        });

        it('should throw error for user not found', async () => {
            // Arrange
            const permanentToken = 'valid-token';
            mockDbManager.models.User.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(authService.resendVerificationEmail(permanentToken)).rejects.toThrow('User not found');
        });

        it('should throw error for already verified email', async () => {
            // Arrange
            const permanentToken = 'valid-token';
            mockUser.emailVerified = true;

            // Act & Assert
            await expect(authService.resendVerificationEmail(permanentToken)).rejects.toThrow('Email already verified');
        });
    });

    describe('revokeAllRefreshTokens', () => {
        it('should revoke all refresh tokens successfully', async () => {
            // Arrange
            const userId = 'user-id';
            mockDbManager.models.RefreshToken.update.mockResolvedValue();

            // Act
            await authService.revokeAllRefreshTokens(userId);

            // Assert
            expect(mockDbManager.models.RefreshToken.update).toHaveBeenCalledWith(
                { isRevoked: true },
                { where: { userId: 'user-id', isRevoked: false } }
            );
        });
    });

    describe('generateTokenPair', () => {
        const mockUser = { id: 'user-id', email: 'test@example.com', roleId: 1 };

        beforeEach(() => {
            mockJwt.sign.mockReturnValue('mock-token');
            mockUuidv4.mockReturnValue('mock-jti');
            mockDbManager.models.RefreshToken.create.mockResolvedValue();
        });

        it('should generate token pair successfully', async () => {
            // Act
            const result = await authService.generateTokenPair(mockUser);

            // Assert
            expect(mockJwt.sign).toHaveBeenCalledTimes(2);
            expect(mockDbManager.models.RefreshToken.create).toHaveBeenCalled();
            expect(result).toHaveProperty('accessToken');
            expect(result).toHaveProperty('refreshToken');
        });

        it('should throw error for invalid user data', async () => {
            // Arrange
            const invalidUser = null;

            // Act & Assert
            await expect(authService.generateTokenPair(invalidUser)).rejects.toThrow('Invalid user data for token generation');
        });
    });
});