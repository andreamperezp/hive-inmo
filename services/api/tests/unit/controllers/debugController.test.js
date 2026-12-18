import { jest } from '@jest/globals';

// Mock de Sequelize y modelos
const mockUserToken = {
    findAll: jest.fn()
};

const mockSequelize = {
    Sequelize: {
        DataTypes: {}
    }
};



// Mock de módulos
jest.unstable_mockModule('sequelize', () => ({
    Sequelize: class MockSequelize {
        constructor() {
            return mockUserToken;
        }
    }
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

jest.unstable_mockModule('../../../src/database/models/userToken.js', () => ({
    default: () => mockUserToken
}));

// Importar el controller después de los mocks
const { default: debugController } = await import('../../../src/app/controllers/debugController.js');

describe('DebugController Unit Tests', () => {
    let mockReq, mockRes;

    beforeEach(() => {
        jest.clearAllMocks();
        
        mockReq = {};
        
        mockRes = {
            json: jest.fn(),
            status: jest.fn().mockReturnThis()
        };
    });

    describe('getLatestTokens', () => {
        it('should get latest verification tokens successfully', async () => {
            // Arrange
            const mockTokens = [
                {
                    id: 'token-1',
                    userId: 'user-1',
                    type: 'email_verification',
                    expiresAt: new Date(),
                    usedAt: null,
                    createdAt: new Date()
                },
                {
                    id: 'token-2',
                    userId: 'user-2',
                    type: 'email_verification',
                    expiresAt: new Date(),
                    usedAt: new Date(),
                    createdAt: new Date()
                }
            ];
            mockUserToken.findAll.mockResolvedValue(mockTokens);

            // Act
            await debugController.getLatestTokens(mockReq, mockRes);

            // Assert
            expect(mockUserToken.findAll).toHaveBeenCalledWith({
                where: { type: 'email_verification' },
                order: [['created_at', 'DESC']],
                limit: 5
            });
            expect(mockRes.json).toHaveBeenCalledWith({
                message: 'Latest verification tokens (for debugging)',
                tokens: expect.arrayContaining([
                    expect.objectContaining({
                        id: 'token-1',
                        userId: 'user-1',
                        type: 'email_verification'
                    }),
                    expect.objectContaining({
                        id: 'token-2',
                        userId: 'user-2',
                        type: 'email_verification'
                    })
                ])
            });
        });

        it('should handle database errors', async () => {
            // Arrange
            const error = new Error('Database connection failed');
            mockUserToken.findAll.mockRejectedValue(error);
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

            // Act
            await debugController.getLatestTokens(mockReq, mockRes);

            // Assert
            expect(consoleSpy).toHaveBeenCalledWith('Debug tokens error:', error);
            expect(mockRes.status).toHaveBeenCalledWith(500);
            expect(mockRes.json).toHaveBeenCalledWith({ error: 'Internal Server Error' });

            consoleSpy.mockRestore();
        });

        it('should return empty array when no tokens found', async () => {
            // Arrange
            mockUserToken.findAll.mockResolvedValue([]);

            // Act
            await debugController.getLatestTokens(mockReq, mockRes);

            // Assert
            expect(mockRes.json).toHaveBeenCalledWith({
                message: 'Latest verification tokens (for debugging)',
                tokens: []
            });
        });
    });
});