import { jest } from '@jest/globals';

// Mock de todas las dependencias
const mockDbManager = {
    models: {
        User: {
            findAndCountAll: jest.fn(),
            findByPk: jest.fn(),
            findOne: jest.fn()
        },
        Role: {},
        BusinessProfile: {}
    }
};

const mockFormatters = {
    formatUserResponse: jest.fn((user, role, businessProfile) => ({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        role: role?.key || 'persona'
    }))
};

// Mock de módulos
jest.unstable_mockModule('../../../src/database/manager.js', () => ({
    default: mockDbManager
}));

jest.unstable_mockModule('../../../src/app/utils/responseFormatter.js', () => mockFormatters);

// Importar el service después de los mocks
const { default: userService } = await import('../../../src/app/services/userService.js');

describe('UserService Unit Tests', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        process.env.CHAT_SECURITY_KEY = 'test-security-key';
    });

    describe('findUsers', () => {
        const mockUsers = [
            { id: 'user-1', email: 'user1@example.com', firstName: 'John', role: { key: 'persona' } },
            { id: 'user-2', email: 'user2@example.com', firstName: 'Jane', role: { key: 'empresa' } }
        ];

        beforeEach(() => {
            mockDbManager.models.User.findAndCountAll.mockResolvedValue({
                count: 2,
                rows: mockUsers
            });
        });

        it('should find users with basic filters', async () => {
            // Arrange
            const filters = { page: 1, limit: 10 };

            // Act
            const result = await userService.findUsers(filters);

            // Assert
            expect(mockDbManager.models.User.findAndCountAll).toHaveBeenCalledWith({
                where: {},
                limit: 10,
                offset: 0,
                order: [['created_at', 'DESC']],
                attributes: { exclude: ['passwordHash'] },
                include: [
                    { model: mockDbManager.models.Role, as: 'role', attributes: ['id', 'name', 'key'] },
                    { model: mockDbManager.models.BusinessProfile, as: 'businessProfile', required: false }
                ]
            });
            expect(result).toEqual({
                total: 2,
                page: 1,
                limit: 10,
                users: expect.any(Array)
            });
            expect(mockFormatters.formatUserResponse).toHaveBeenCalledTimes(2);
        });

        it('should find users with email filter', async () => {
            // Arrange
            const filters = { email: 'john', page: 1, limit: 10 };

            // Act
            await userService.findUsers(filters);

            // Assert
            expect(mockDbManager.models.User.findAndCountAll).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({
                        email: expect.any(Object)
                    })
                })
            );
        });

        it('should find users with multiple filters', async () => {
            // Arrange
            const filters = {
                firstName: 'John',
                province: 'Buenos Aires',
                isActive: 'true',
                page: 2,
                limit: 5
            };

            // Act
            await userService.findUsers(filters);

            // Assert
            expect(mockDbManager.models.User.findAndCountAll).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({
                        firstName: expect.any(Object),
                        province: expect.any(Object),
                        isActive: true
                    }),
                    limit: 5,
                    offset: 5
                })
            );
        });

        it('should find users with custom sorting', async () => {
            // Arrange
            const filters = { sort: 'firstName:ASC', page: 1, limit: 10 };

            // Act
            await userService.findUsers(filters);

            // Assert
            expect(mockDbManager.models.User.findAndCountAll).toHaveBeenCalledWith(
                expect.objectContaining({
                    order: [['firstName', 'ASC']]
                })
            );
        });
    });

    describe('getUserById', () => {
        const mockUser = {
            id: 'user-id',
            email: 'test@example.com',
            firstName: 'John',
            role: { key: 'persona' },
            businessProfile: null
        };

        it('should get user by ID successfully', async () => {
            // Arrange
            mockDbManager.models.User.findByPk.mockResolvedValue(mockUser);

            // Act
            const result = await userService.getUserById('user-id');

            // Assert
            expect(mockDbManager.models.User.findByPk).toHaveBeenCalledWith('user-id', {
                attributes: { exclude: ['passwordHash'] },
                include: [
                    { model: mockDbManager.models.Role, as: 'role', attributes: ['id', 'name', 'key'] },
                    { model: mockDbManager.models.BusinessProfile, as: 'businessProfile', required: false }
                ]
            });
            expect(mockFormatters.formatUserResponse).toHaveBeenCalledWith(mockUser, mockUser.role, mockUser.businessProfile);
        });

        it('should throw error for user not found', async () => {
            // Arrange
            mockDbManager.models.User.findByPk.mockResolvedValue(null);

            // Act & Assert
            await expect(userService.getUserById('nonexistent-id')).rejects.toThrow('User not found');
        });
    });

    describe('getUserProfile', () => {
        it('should get user profile (alias for getUserById)', async () => {
            // Arrange
            const mockUser = { id: 'user-id', email: 'test@example.com' };
            mockDbManager.models.User.findByPk.mockResolvedValue(mockUser);

            // Act
            const result = await userService.getUserProfile('user-id');

            // Assert
            expect(mockDbManager.models.User.findByPk).toHaveBeenCalledWith('user-id', expect.any(Object));
        });
    });

    describe('searchUsers', () => {
        const mockUsers = [
            { id: 'user-1', firstName: 'John', lastName: 'Doe', role: { key: 'persona' } }
        ];

        beforeEach(() => {
            mockDbManager.models.User.findAndCountAll.mockResolvedValue({
                count: 1,
                rows: mockUsers
            });
        });

        it('should search users by term', async () => {
            // Arrange
            const searchTerm = 'John';
            const page = 1;
            const limit = 20;

            // Act
            const result = await userService.searchUsers(searchTerm, page, limit);

            // Assert
            expect(mockDbManager.models.User.findAndCountAll).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({
                        isActive: true
                    }),
                    attributes: { exclude: ['passwordHash'] },
                    limit: 20,
                    offset: 0,
                    order: [['firstName', 'ASC']]
                })
            );
            expect(result).toHaveProperty('users');
            expect(result).toHaveProperty('pagination');
            expect(result.pagination.total).toBe(1);
        });

        it('should handle pagination in search', async () => {
            // Arrange
            const searchTerm = 'test';
            const page = 2;
            const limit = 10;

            // Act
            await userService.searchUsers(searchTerm, page, limit);

            // Assert
            expect(mockDbManager.models.User.findAndCountAll).toHaveBeenCalledWith(
                expect.objectContaining({
                    limit: 10,
                    offset: 10
                })
            );
        });
    });

    describe('getUserForChat', () => {
        const mockUser = {
            id: 'user-id',
            firstName: 'John',
            lastName: 'Doe',
            avatarUrl: 'avatar.jpg',
            role: { key: 'persona' }
        };

        beforeEach(() => {
            mockDbManager.models.User.findOne.mockResolvedValue(mockUser);
        });

        it('should get user for chat with valid security key', async () => {
            // Arrange
            const securityParam = 'test-security-key';
            const userId = 'user-id';

            // Act
            const result = await userService.getUserForChat(securityParam, userId);

            // Assert
            expect(mockDbManager.models.User.findOne).toHaveBeenCalledWith({
                where: {
                    id: 'user-id',
                    isActive: true
                },
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl'],
                include: [{
                    model: mockDbManager.models.Role,
                    as: 'role',
                    attributes: ['key']
                }]
            });
            expect(result).toEqual({
                id: 'user-id',
                name: 'John Doe',
                avatarUrl: 'avatar.jpg',
                role: 'persona'
            });
        });

        it('should handle user with no last name', async () => {
            // Arrange
            const mockUserNoLastName = {
                id: 'user-id',
                firstName: 'Company Name',
                lastName: null,
                avatarUrl: 'avatar.jpg',
                role: { key: 'empresa' }
            };
            mockDbManager.models.User.findOne.mockResolvedValue(mockUserNoLastName);

            // Act
            const result = await userService.getUserForChat('test-security-key', 'user-id');

            // Assert
            expect(result.name).toBe('Company Name');
        });

        it('should throw error for invalid security parameter', async () => {
            // Arrange
            const securityParam = 'invalid-key';
            const userId = 'user-id';

            // Act & Assert
            await expect(userService.getUserForChat(securityParam, userId)).rejects.toThrow('Invalid security parameter');
        });

        it('should throw error for user not found', async () => {
            // Arrange
            const securityParam = 'test-security-key';
            const userId = 'nonexistent-id';
            mockDbManager.models.User.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(userService.getUserForChat(securityParam, userId)).rejects.toThrow('User not found');
        });
    });

    describe('_buildWhereClause', () => {
        it('should build where clause with email filter', () => {
            // Arrange
            const filters = { email: 'test@example.com' };

            // Act
            const result = userService._buildWhereClause(filters);

            // Assert
            expect(result).toHaveProperty('email');
        });

        it('should build where clause with multiple filters', () => {
            // Arrange
            const filters = {
                firstName: 'John',
                lastName: 'Doe',
                province: 'Buenos Aires',
                roleId: 1,
                isActive: 'true'
            };

            // Act
            const result = userService._buildWhereClause(filters);

            // Assert
            expect(result).toHaveProperty('firstName');
            expect(result).toHaveProperty('lastName');
            expect(result).toHaveProperty('province');
            expect(result).toHaveProperty('roleId');
            expect(result).toHaveProperty('isActive');
            expect(result.isActive).toBe(true);
        });

        it('should handle isActive false', () => {
            // Arrange
            const filters = { isActive: 'false' };

            // Act
            const result = userService._buildWhereClause(filters);

            // Assert
            expect(result.isActive).toBe(false);
        });
    });

    describe('_buildPagination', () => {
        it('should build pagination with default values', () => {
            // Arrange
            const filters = {};

            // Act
            const result = userService._buildPagination(filters);

            // Assert
            expect(result).toEqual({
                limit: 20,
                offset: 0,
                page: 1
            });
        });

        it('should build pagination with custom values', () => {
            // Arrange
            const filters = { page: '3', limit: '5' };

            // Act
            const result = userService._buildPagination(filters);

            // Assert
            expect(result).toEqual({
                limit: 5,
                offset: 10,
                page: 3
            });
        });

        it('should handle invalid values', () => {
            // Arrange
            const filters = { page: '-1', limit: '0' };

            // Act
            const result = userService._buildPagination(filters);

            // Assert
            expect(result.page).toBe(1);
            expect(result.limit).toBe(20); // Default limit when invalid
        });
    });

    describe('_buildOrder', () => {
        it('should build default order', () => {
            // Arrange
            const filters = {};

            // Act
            const result = userService._buildOrder(filters);

            // Assert
            expect(result).toEqual([['created_at', 'DESC']]);
        });

        it('should build custom order ASC', () => {
            // Arrange
            const filters = { sort: 'firstName:ASC' };

            // Act
            const result = userService._buildOrder(filters);

            // Assert
            expect(result).toEqual([['firstName', 'ASC']]);
        });

        it('should build custom order DESC', () => {
            // Arrange
            const filters = { sort: 'email:DESC' };

            // Act
            const result = userService._buildOrder(filters);

            // Assert
            expect(result).toEqual([['email', 'DESC']]);
        });

        it('should default to DESC for invalid direction', () => {
            // Arrange
            const filters = { sort: 'firstName:INVALID' };

            // Act
            const result = userService._buildOrder(filters);

            // Assert
            expect(result).toEqual([['firstName', 'DESC']]);
        });
    });
});