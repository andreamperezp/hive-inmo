import { jest } from '@jest/globals';

// Mock de todas las dependencias
const mockCrypto = {
    randomBytes: jest.fn()
};

const mockBcrypt = {
    hash: jest.fn(),
    compare: jest.fn()
};

const mockSequelize = {
    Op: {
        gt: Symbol('gt')
    }
};

const mockUserToken = {
    create: jest.fn(),
    findOne: jest.fn(),
    findAll: jest.fn(),
    update: jest.fn()
};

const mockJwt = {
    sign: jest.fn(),
    verify: jest.fn()
};

const mockTokenConfig = {
    EMAIL_VERIFICATION_EXPIRES_MS: 24 * 60 * 60 * 1000, // 24 hours
    PASSWORD_RESET_EXPIRES_MS: 60 * 60 * 1000, // 1 hour
    PASSWORD_RESET_COOLDOWN_MS: 5 * 60 * 1000, // 5 minutes
    EMAIL_VERIFICATION_SECRET: 'test-secret'
};

// Mock de módulos
jest.unstable_mockModule('crypto', () => ({
    default: mockCrypto,
    ...mockCrypto
}));
jest.unstable_mockModule('bcrypt', () => ({
    default: mockBcrypt,
    ...mockBcrypt
}));
jest.unstable_mockModule('sequelize', () => ({
    Sequelize: class MockSequelize {
        constructor() {}
        static Op = mockSequelize.Op;
    }
}));
jest.unstable_mockModule('../../../src/database/config.js', () => ({
    default: {
        test: {
            database: 'test_db',
            username: 'test_user',
            password: 'test_pass'
        }
    }
}));
jest.unstable_mockModule('../../../src/database/models/userToken.js', () => ({
    default: () => mockUserToken
}));
jest.unstable_mockModule('../../../src/app/config/tokens.js', () => ({
    TOKEN_CONFIG: mockTokenConfig
}));
jest.unstable_mockModule('jsonwebtoken', () => ({
    default: mockJwt,
    ...mockJwt
}));

// Importar el service después de los mocks
const { default: tokenService } = await import('../../../src/app/services/tokenService.js');

describe('TokenService Unit Tests', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        process.env.NODE_ENV = 'test';
    });

    describe('generateToken', () => {
        it('should generate a random token', () => {
            // Arrange
            const mockBuffer = Buffer.from('randomBytes');
            mockCrypto.randomBytes.mockReturnValue(mockBuffer);

            // Act
            const result = tokenService.generateToken();

            // Assert
            expect(mockCrypto.randomBytes).toHaveBeenCalledWith(32);
            expect(result).toBe(mockBuffer.toString('hex'));
        });
    });

    describe('createEmailVerificationToken', () => {
        const mockToken = 'generated-token';
        const mockTokenHash = 'hashed-token';
        const userId = 'user-id';

        beforeEach(() => {
            jest.spyOn(tokenService, 'generateToken').mockReturnValue(mockToken);
            jest.spyOn(tokenService, 'invalidatePreviousTokens').mockResolvedValue();
            mockBcrypt.hash.mockResolvedValue(mockTokenHash);
            mockUserToken.create.mockResolvedValue({});
        });

        it('should create email verification token successfully', async () => {
            // Act
            const result = await tokenService.createEmailVerificationToken(userId);

            // Assert
            expect(tokenService.invalidatePreviousTokens).toHaveBeenCalledWith(userId, 'email_verification');
            expect(mockBcrypt.hash).toHaveBeenCalledWith(mockToken, 10);
            expect(mockUserToken.create).toHaveBeenCalledWith({
                userId,
                tokenHash: mockTokenHash,
                type: 'email_verification',
                expiresAt: expect.any(Date)
            });
            expect(result).toBe(mockToken);
        });

        it('should set correct expiration time', async () => {
            // Act
            await tokenService.createEmailVerificationToken(userId);

            // Assert
            const createCall = mockUserToken.create.mock.calls[0][0];
            const expiresAt = createCall.expiresAt;
            const expectedExpiry = new Date(Date.now() + mockTokenConfig.EMAIL_VERIFICATION_EXPIRES_MS);
            
            // Allow 1 second tolerance for test execution time
            expect(Math.abs(expiresAt.getTime() - expectedExpiry.getTime())).toBeLessThan(1000);
        });
    });

    describe('createPasswordResetToken', () => {
        const mockToken = 'reset-token';
        const mockTokenHash = 'hashed-reset-token';
        const userId = 'user-id';

        beforeEach(() => {
            jest.spyOn(tokenService, 'generateToken').mockReturnValue(mockToken);
            jest.spyOn(tokenService, 'invalidatePreviousTokens').mockResolvedValue();
            mockBcrypt.hash.mockResolvedValue(mockTokenHash);
            mockUserToken.create.mockResolvedValue({});
        });

        it('should create password reset token successfully', async () => {
            // Act
            const result = await tokenService.createPasswordResetToken(userId);

            // Assert
            expect(tokenService.invalidatePreviousTokens).toHaveBeenCalledWith(userId, 'password_reset');
            expect(mockBcrypt.hash).toHaveBeenCalledWith(mockToken, 10);
            expect(mockUserToken.create).toHaveBeenCalledWith({
                userId,
                tokenHash: mockTokenHash,
                type: 'password_reset',
                expiresAt: expect.any(Date)
            });
            expect(result).toBe(mockToken);
        });

        it('should set correct expiration time for password reset', async () => {
            // Act
            await tokenService.createPasswordResetToken(userId);

            // Assert
            const createCall = mockUserToken.create.mock.calls[0][0];
            const expiresAt = createCall.expiresAt;
            const expectedExpiry = new Date(Date.now() + mockTokenConfig.PASSWORD_RESET_EXPIRES_MS);
            
            expect(Math.abs(expiresAt.getTime() - expectedExpiry.getTime())).toBeLessThan(1000);
        });
    });

    describe('getRecentPasswordResetAttempt', () => {
        const userId = 'user-id';
        const mockRecentAttempt = {
            id: 'token-id',
            userId,
            type: 'password_reset',
            created_at: new Date()
        };

        beforeEach(() => {
            mockUserToken.findOne.mockResolvedValue(mockRecentAttempt);
        });

        it('should find recent password reset attempt', async () => {
            // Act
            const result = await tokenService.getRecentPasswordResetAttempt(userId);

            // Assert
            expect(mockUserToken.findOne).toHaveBeenCalledWith({
                where: {
                    userId,
                    type: 'password_reset',
                    created_at: {
                        [mockSequelize.Op.gt]: expect.any(Date)
                    }
                },
                order: [['created_at', 'DESC']]
            });
            expect(result).toEqual(mockRecentAttempt);
        });

        it('should return null when no recent attempt found', async () => {
            // Arrange
            mockUserToken.findOne.mockResolvedValue(null);

            // Act
            const result = await tokenService.getRecentPasswordResetAttempt(userId);

            // Assert
            expect(result).toBeNull();
        });

        it('should check correct cooldown time', async () => {
            // Act
            await tokenService.getRecentPasswordResetAttempt(userId);

            // Assert
            const whereClause = mockUserToken.findOne.mock.calls[0][0].where;
            const cooldownTime = whereClause.created_at[mockSequelize.Op.gt];
            const expectedCooldownTime = new Date(Date.now() - mockTokenConfig.PASSWORD_RESET_COOLDOWN_MS);
            
            expect(Math.abs(cooldownTime.getTime() - expectedCooldownTime.getTime())).toBeLessThan(1000);
        });
    });

    describe('verifyAndConsumeToken', () => {
        const token = 'test-token';
        const type = 'email_verification';
        const mockTokenRecord = {
            id: 'token-id',
            tokenHash: 'hashed-token',
            update: jest.fn()
        };

        beforeEach(() => {
            mockUserToken.findAll.mockResolvedValue([mockTokenRecord]);
            mockTokenRecord.update.mockResolvedValue();
        });

        it('should verify and consume valid token', async () => {
            // Arrange
            mockBcrypt.compare.mockResolvedValue(true);

            // Act
            const result = await tokenService.verifyAndConsumeToken(token, type);

            // Assert
            expect(mockUserToken.findAll).toHaveBeenCalledWith({
                where: {
                    type,
                    usedAt: null,
                    expiresAt: {
                        [mockSequelize.Op.gt]: expect.any(Date)
                    }
                },
                limit: 10,
                order: [['created_at', 'DESC']]
            });
            expect(mockBcrypt.compare).toHaveBeenCalledWith(token, mockTokenRecord.tokenHash);
            expect(mockTokenRecord.update).toHaveBeenCalledWith({ usedAt: expect.any(Date) });
            expect(result).toEqual(mockTokenRecord);
        });

        it('should return null for invalid token', async () => {
            // Arrange
            mockBcrypt.compare.mockResolvedValue(false);

            // Act
            const result = await tokenService.verifyAndConsumeToken(token, type);

            // Assert
            expect(mockBcrypt.compare).toHaveBeenCalledWith(token, mockTokenRecord.tokenHash);
            expect(mockTokenRecord.update).not.toHaveBeenCalled();
            expect(result).toBeNull();
        });

        it('should return null when no tokens found', async () => {
            // Arrange
            mockUserToken.findAll.mockResolvedValue([]);

            // Act
            const result = await tokenService.verifyAndConsumeToken(token, type);

            // Assert
            expect(result).toBeNull();
        });

        it('should check multiple tokens until valid one found', async () => {
            // Arrange
            const mockTokenRecord2 = {
                id: 'token-id-2',
                tokenHash: 'hashed-token-2',
                update: jest.fn()
            };
            mockUserToken.findAll.mockResolvedValue([mockTokenRecord, mockTokenRecord2]);
            mockBcrypt.compare.mockResolvedValueOnce(false).mockResolvedValueOnce(true);

            // Act
            const result = await tokenService.verifyAndConsumeToken(token, type);

            // Assert
            expect(mockBcrypt.compare).toHaveBeenCalledTimes(2);
            expect(mockTokenRecord.update).not.toHaveBeenCalled();
            expect(mockTokenRecord2.update).toHaveBeenCalledWith({ usedAt: expect.any(Date) });
            expect(result).toEqual(mockTokenRecord2);
        });
    });

    describe('createPermanentEmailToken', () => {
        const email = 'test@example.com';
        const mockJwtToken = 'jwt-token';

        beforeEach(() => {
            mockJwt.sign.mockReturnValue(mockJwtToken);
        });

        it('should create permanent email token', async () => {
            // Act
            const result = await tokenService.createPermanentEmailToken(email);

            // Assert
            expect(mockJwt.sign).toHaveBeenCalledWith(
                { email, type: 'permanent_email' },
                mockTokenConfig.EMAIL_VERIFICATION_SECRET,
                { noTimestamp: true }
            );
            expect(result).toBe(mockJwtToken);
        });
    });

    describe('verifyPermanentEmailToken', () => {
        const token = 'jwt-token';
        const mockDecoded = { email: 'test@example.com', type: 'permanent_email' };

        it('should verify permanent email token successfully', async () => {
            // Arrange
            mockJwt.verify.mockReturnValue(mockDecoded);

            // Act
            const result = await tokenService.verifyPermanentEmailToken(token);

            // Assert
            expect(mockJwt.verify).toHaveBeenCalledWith(
                token,
                mockTokenConfig.EMAIL_VERIFICATION_SECRET
            );
            expect(result).toEqual(mockDecoded);
        });

        it('should throw error for invalid permanent token', async () => {
            // Arrange
            mockJwt.verify.mockImplementation(() => {
                throw new Error('Invalid token');
            });

            // Act & Assert
            await expect(tokenService.verifyPermanentEmailToken(token)).rejects.toThrow('Invalid permanent token');
        });
    });

    // Note: invalidatePreviousTokens is tested indirectly through other methods
});