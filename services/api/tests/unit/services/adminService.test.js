import { jest } from '@jest/globals';

// Mock de todas las dependencias
const mockDbManager = {
    models: {
        User: {
            findByPk: jest.fn(),
            findOne: jest.fn(),
            findAll: jest.fn(),
            findAndCountAll: jest.fn(),
            count: jest.fn(),
            scope: jest.fn(() => ({
                findByPk: jest.fn(),
                findAll: jest.fn(),
                findAndCountAll: jest.fn(),
                count: jest.fn()
            })),
            update: jest.fn()
        },
        Role: {
            findOne: jest.fn(),
            findAll: jest.fn()
        },
        BusinessProfile: {
            create: jest.fn(),
            update: jest.fn()
        },
        Post: {
            findByPk: jest.fn(),
            findAll: jest.fn(),
            findAndCountAll: jest.fn(),
            count: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
            scope: jest.fn(() => ({
                findAll: jest.fn()
            }))
        },
        Comment: {
            count: jest.fn()
        },
        Reaction: {
            count: jest.fn(),
            findAll: jest.fn()
        },
        Share: {
            count: jest.fn(),
            findByPk: jest.fn()
        },
        ModerationAction: {
            create: jest.fn(),
            findAndCountAll: jest.fn(),
            count: jest.fn(),
            findAll: jest.fn()
        },
        RefreshToken: {
            update: jest.fn(),
            count: jest.fn(),
            findOne: jest.fn()
        }
    },
    sequelize: {
        transaction: jest.fn(() => ({
            commit: jest.fn(),
            rollback: jest.fn()
        })),
        query: jest.fn(),
        fn: jest.fn(),
        col: jest.fn(),
        QueryTypes: { SELECT: 'SELECT' },
        Op: {
            or: Symbol('or'),
            iLike: Symbol('iLike'),
            ne: Symbol('ne'),
            gte: Symbol('gte'),
            lte: Symbol('lte'),
            gt: Symbol('gt')
        }
    }
};

const mockEmailService = {
    sendWarningNotification: jest.fn(),
    sendModerationNotification: jest.fn(),
    sendAccountBlocked: jest.fn(),
    sendAccountDeleted: jest.fn()
};

const mockUploadToS3 = jest.fn();

// Mock de módulos
jest.unstable_mockModule('../../../src/database/manager.js', () => ({
    default: mockDbManager
}));

jest.unstable_mockModule('../../../src/app/services/emailService.js', () => ({
    default: mockEmailService
}));

jest.unstable_mockModule('../../../src/app/middlewares/uploadToS3.js', () => ({
    default: mockUploadToS3
}));

// Importar el service después de los mocks
const { default: adminService } = await import('../../../src/app/services/adminService.js');

describe('AdminService Unit Tests', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('getAllUsers', () => {
        const mockUsers = [
            {
                id: 'user-1',
                email: 'user1@test.com',
                firstName: 'John',
                lastName: 'Doe',
                isActive: true,
                role: { key: 'persona', name: 'Persona' },
                get: jest.fn(() => ({
                    id: 'user-1',
                    email: 'user1@test.com',
                    firstName: 'John',
                    lastName: 'Doe',
                    isActive: true,
                    role: { key: 'persona', name: 'Persona' }
                }))
            }
        ];

        beforeEach(() => {
            mockDbManager.models.User.scope.mockReturnValue({
                findAndCountAll: jest.fn().mockResolvedValue({
                    count: 1,
                    rows: mockUsers
                })
            });
            mockDbManager.models.Role.findOne.mockResolvedValue({ id: 1, key: 'persona' });
        });

        it('should get all users with pagination', async () => {
            // Act
            const result = await adminService.getAllUsers(1, 10);

            // Assert
            expect(mockDbManager.models.User.scope).toHaveBeenCalledWith('includeDeleted');
            expect(result).toHaveProperty('data');
            expect(result).toHaveProperty('pagination');
            expect(result.pagination.page).toBe(1);
            expect(result.pagination.limit).toBe(10);
        });

        it('should apply role filter', async () => {
            // Act
            await adminService.getAllUsers(1, 10, { role: 'persona' });

            // Assert
            expect(mockDbManager.models.Role.findOne).toHaveBeenCalledWith({ where: { key: 'persona' } });
        });

        it('should apply status filter for active users', async () => {
            // Act
            await adminService.getAllUsers(1, 10, { status: 'active' });

            // Assert
            const findAndCountAllCall = mockDbManager.models.User.scope().findAndCountAll;
            expect(findAndCountAllCall).toHaveBeenCalledWith(expect.objectContaining({
                where: expect.objectContaining({
                    isActive: true,
                    isDeleted: false
                })
            }));
        });
    });

    describe('getUserDetails', () => {
        const mockUser = {
            id: 'user-id',
            email: 'test@test.com',
            firstName: 'John',
            role: { key: 'persona' },
            get: jest.fn(() => ({
                id: 'user-id',
                email: 'test@test.com',
                firstName: 'John',
                role: { key: 'persona' }
            }))
        };

        beforeEach(() => {
            mockDbManager.models.User.scope.mockReturnValue({
                findByPk: jest.fn().mockResolvedValue(mockUser)
            });
            mockDbManager.models.RefreshToken.count.mockResolvedValue(2);
            mockDbManager.models.RefreshToken.findOne.mockResolvedValue({
                updated_at: new Date()
            });
        });

        it('should get user details successfully', async () => {
            // Act
            const result = await adminService.getUserDetails('user-id');

            // Assert
            expect(mockDbManager.models.User.scope).toHaveBeenCalledWith('includeDeleted');
            expect(result).toHaveProperty('id', 'user-id');
            expect(result).toHaveProperty('systemStatus');
            expect(result.systemStatus).toHaveProperty('activeSessions', 2);
        });

        it('should throw error for user not found', async () => {
            // Arrange
            mockDbManager.models.User.scope.mockReturnValue({
                findByPk: jest.fn().mockResolvedValue(null)
            });

            // Act & Assert
            await expect(adminService.getUserDetails('nonexistent-id')).rejects.toThrow('User not found');
        });
    });

    describe('toggleUserStatus', () => {
        const mockUser = {
            id: 'user-id',
            isDeleted: false,
            update: jest.fn()
        };

        beforeEach(() => {
            mockDbManager.models.User.scope.mockReturnValue({
                findByPk: jest.fn().mockResolvedValue(mockUser)
            });
        });

        it('should activate user successfully', async () => {
            // Act
            const result = await adminService.toggleUserStatus('user-id', true);

            // Assert
            expect(mockUser.update).toHaveBeenCalledWith({ isActive: true }, expect.objectContaining({ transaction: expect.any(Object) }));
            expect(result.message).toBe('User activated successfully');
            expect(result.isActive).toBe(true);
        });

        it('should deactivate user successfully', async () => {
            // Arrange
            const mockUserWithEmail = {
                id: 'user-id',
                isDeleted: false,
                firstName: 'John',
                email: 'john@test.com',
                update: jest.fn()
            };
            const mockAdmin = {
                id: 'admin-id',
                firstName: 'Admin',
                lastName: 'User'
            };
            
            // Mock User.scope().findByPk para el usuario
            mockDbManager.models.User.scope.mockReturnValue({
                findByPk: jest.fn().mockResolvedValue(mockUserWithEmail)
            });
            
            // Mock User.findByPk para el admin
            mockDbManager.models.User.findByPk.mockResolvedValue(mockAdmin);
            
            // Mock emailService to prevent errors
            mockEmailService.sendWarningNotification.mockResolvedValue();

            // Act
            const result = await adminService.toggleUserStatus('user-id', false, 'admin-id');

            // Assert
            expect(mockUserWithEmail.update).toHaveBeenCalledWith({ isActive: false }, expect.objectContaining({ transaction: expect.any(Object) }));
            expect(result.message).toBe('User deactivated successfully');
            expect(result.isActive).toBe(false);
        });

        it('should throw error for deleted user', async () => {
            // Arrange
            const deletedUser = { ...mockUser, isDeleted: true };
            mockDbManager.models.User.scope.mockReturnValue({
                findByPk: jest.fn().mockResolvedValue(deletedUser)
            });

            // Act & Assert
            await expect(adminService.toggleUserStatus('user-id', true)).rejects.toThrow('Cannot modify deleted user');
        });
    });

    describe('deleteUser', () => {
        beforeEach(() => {
            jest.clearAllMocks();
        });

        it('should delete user successfully', async () => {
            // Arrange - Usuario NO eliminado
            const mockUserNotDeleted = {
                id: 'user-id',
                isDeleted: false,
                firstName: 'John',
                email: 'john@test.com',
                update: jest.fn().mockResolvedValue()
            };
            
            // Mock User.scope().findByPk para el usuario
            mockDbManager.models.User.scope.mockReturnValue({
                findByPk: jest.fn().mockResolvedValue(mockUserNotDeleted)
            });
            
            // Mock admin para el email
            const mockAdmin = { firstName: 'Admin', lastName: 'User' };
            mockDbManager.models.User.findByPk.mockResolvedValue(mockAdmin);

            // Act
            const result = await adminService.deleteUser('user-id', 'admin-id');

            // Assert
            expect(mockDbManager.models.User.scope).toHaveBeenCalledWith('includeDeleted');
            expect(mockUserNotDeleted.update).toHaveBeenCalledWith({
                isDeleted: true,
                isActive: false
            }, expect.objectContaining({ transaction: expect.any(Object) }));
            expect(result.message).toBe('User deleted successfully');
        });

        it('should throw error for already deleted user', async () => {
            // Arrange - Usuario YA eliminado
            const deletedUser = {
                id: 'user-id',
                isDeleted: true,
                update: jest.fn()
            };
            
            // Mock User.scope().findByPk para el usuario eliminado
            mockDbManager.models.User.scope.mockReturnValue({
                findByPk: jest.fn().mockResolvedValue(deletedUser)
            });

            // Act & Assert
            await expect(adminService.deleteUser('user-id', 'admin-id')).rejects.toThrow('User already deleted');
        });

        it('should throw error for user not found', async () => {
            // Arrange
            mockDbManager.models.User.scope.mockReturnValue({
                findByPk: jest.fn().mockResolvedValue(null)
            });

            // Act & Assert
            await expect(adminService.deleteUser('nonexistent-id', 'admin-id')).rejects.toThrow('User not found');
        });
    });

    describe('changeUserRole', () => {
        const mockUser = {
            id: 'user-id',
            isDeleted: false,
            update: jest.fn()
        };
        const mockRole = { id: 2, key: 'empresa' };

        beforeEach(() => {
            mockDbManager.models.User.findByPk.mockResolvedValue(mockUser);
            mockDbManager.models.Role.findOne.mockResolvedValue(mockRole);
        });

        it('should change user role successfully', async () => {
            // Act
            const result = await adminService.changeUserRole('user-id', 'empresa', 'admin-id');

            // Assert
            expect(mockDbManager.models.Role.findOne).toHaveBeenCalledWith({ where: { key: 'empresa' } });
            expect(mockUser.update).toHaveBeenCalledWith({ roleId: 2 }, expect.objectContaining({ transaction: expect.any(Object) }));
            expect(result.newRole).toBe('empresa');
        });

        it('should throw error for invalid role', async () => {
            // Arrange
            mockDbManager.models.Role.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(adminService.changeUserRole('user-id', 'invalid', 'admin-id')).rejects.toThrow('Invalid role');
        });
    });

    describe('moderatePost', () => {
        const mockPost = {
            id: 'post-id',
            isDeleted: false,
            update: jest.fn(),
            author: { id: 'author-id', firstName: 'John', email: 'john@test.com' }
        };
        const mockTransaction = {
            commit: jest.fn(),
            rollback: jest.fn()
        };

        beforeEach(() => {
            mockDbManager.models.Post.findByPk.mockResolvedValue(mockPost);
            mockDbManager.models.Share.findByPk.mockResolvedValue(null);
            mockDbManager.sequelize.transaction.mockResolvedValue(mockTransaction);
            mockDbManager.models.ModerationAction.create.mockResolvedValue({});
        });

        it('should edit post content successfully', async () => {
            // Arrange
            const moderationData = {
                action: 'edit',
                content: 'Edited content',
                reason: 'Inappropriate language'
            };

            // Act
            const result = await adminService.moderatePost('post-id', 'admin-id', moderationData);

            // Assert
            expect(mockPost.update).toHaveBeenCalledWith({ content: 'Edited content' }, { transaction: mockTransaction });
            expect(mockDbManager.models.ModerationAction.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    adminId: 'admin-id',
                    targetType: 'post',
                    targetId: 'post-id',
                    action: 'edit'
                }),
                { transaction: mockTransaction }
            );
            expect(result.action).toBe('edit');
        });

        it('should hide post successfully', async () => {
            // Arrange
            const moderationData = { action: 'hide', reason: 'Spam' };

            // Act
            const result = await adminService.moderatePost('post-id', 'admin-id', moderationData);

            // Assert
            expect(mockPost.update).toHaveBeenCalledWith({ visibility: 'private' }, { transaction: mockTransaction });
            expect(result.action).toBe('hide');
        });

        it('should delete post successfully', async () => {
            // Arrange
            const moderationData = { action: 'delete', reason: 'Violation' };

            // Act
            const result = await adminService.moderatePost('post-id', 'admin-id', moderationData);

            // Assert
            expect(mockPost.update).toHaveBeenCalledWith({ isDeleted: true }, { transaction: mockTransaction });
            expect(result.action).toBe('delete');
        });

        it('should throw error for invalid action', async () => {
            // Arrange
            const moderationData = { action: 'invalid' };
            // Mock Share.findByPk to return null so it doesn't interfere
            mockDbManager.models.Share.findByPk.mockResolvedValue(null);

            // Act & Assert
            await expect(adminService.moderatePost('post-id', 'admin-id', moderationData)).rejects.toThrow('Invalid moderation action');
        });
    });

    describe('sendWarningNotification', () => {
        const mockUser = { id: 'user-id', firstName: 'John', email: 'john@test.com' };
        const mockAdmin = { id: 'admin-id', firstName: 'Admin', lastName: 'User' };

        beforeEach(() => {
            // Reset mocks
            jest.clearAllMocks();
            
            // Mock User.findByPk para retornar usuario y admin en orden
            mockDbManager.models.User.findByPk
                .mockResolvedValueOnce(mockUser)   // Primera llamada: usuario
                .mockResolvedValueOnce(mockAdmin); // Segunda llamada: admin
            
            mockDbManager.models.ModerationAction.create.mockResolvedValue({});
            mockUploadToS3.mockResolvedValue('https://s3.amazonaws.com/warning.jpg');
        });

        it('should send warning notification successfully', async () => {
            // Arrange
            const warningData = {
                type: 'content_violation',
                content: 'Your post violates community guidelines',
                img_moderation: 'base64imagedata'
            };

            // Act
            const result = await adminService.sendWarningNotification('user-id', 'admin-id', warningData);

            // Assert
            expect(mockEmailService.sendWarningNotification).toHaveBeenCalledWith('john@test.com', expect.objectContaining({
                userName: 'John',
                warningType: 'content_violation',
                warningContent: 'Your post violates community guidelines',
                imageUrl: 'https://s3.amazonaws.com/warning.jpg'
            }));
            expect(result.warningType).toBe('content_violation');
            expect(result.imageUrl).toBe('https://s3.amazonaws.com/warning.jpg');
        });

        it('should send warning without image', async () => {
            // Arrange
            const warningData = {
                type: 'spam',
                content: 'Stop spamming'
            };
            
            // Mock fresh calls for this test
            mockDbManager.models.User.findByPk
                .mockResolvedValueOnce(mockUser)   // Primera llamada: usuario
                .mockResolvedValueOnce(mockAdmin); // Segunda llamada: admin

            // Act
            const result = await adminService.sendWarningNotification('user-id', 'admin-id', warningData);

            // Assert
            expect(mockUploadToS3).not.toHaveBeenCalled();
            expect(mockEmailService.sendWarningNotification).toHaveBeenCalledWith('john@test.com', expect.objectContaining({
                imageUrl: null
            }));
        });
    });

    describe('forceLogout', () => {
        const mockUser = { id: 'user-id' };
        const mockTransaction = {
            commit: jest.fn(),
            rollback: jest.fn()
        };

        beforeEach(() => {
            mockDbManager.models.User.findByPk.mockResolvedValue(mockUser);
            mockDbManager.sequelize.transaction.mockResolvedValue(mockTransaction);
            mockDbManager.models.RefreshToken.update.mockResolvedValue([2]);
            mockDbManager.models.ModerationAction.create.mockResolvedValue({});
        });

        it('should force logout successfully', async () => {
            // Act
            const result = await adminService.forceLogout('user-id', 'admin-id');

            // Assert
            expect(mockDbManager.models.RefreshToken.update).toHaveBeenCalledWith(
                { isRevoked: true },
                { where: { userId: 'user-id', isRevoked: false }, transaction: mockTransaction }
            );
            expect(mockDbManager.models.ModerationAction.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    adminId: 'admin-id',
                    action: 'force_logout'
                }),
                { transaction: mockTransaction }
            );
            expect(result.message).toBe('User sessions terminated successfully');
        });
    });

    describe('getUserStats', () => {
        beforeEach(() => {
            mockDbManager.models.User.scope.mockReturnValue({
                count: jest.fn().mockResolvedValue(100)
            });
            mockDbManager.models.User.count
                .mockResolvedValueOnce(80) // active users
                .mockResolvedValueOnce(15) // inactive users
                .mockResolvedValueOnce(70) // verified
                .mockResolvedValueOnce(10); // unverified
            mockDbManager.models.User.findAll.mockResolvedValue([
                { count: '50', 'role.key': 'persona', 'role.name': 'Persona' },
                { count: '30', 'role.key': 'empresa', 'role.name': 'Empresa' }
            ]);
        });

        it('should get user statistics', async () => {
            // Act
            const result = await adminService.getUserStats();

            // Assert
            expect(result).toHaveProperty('total', 100);
            expect(result).toHaveProperty('active', 80);
            expect(result).toHaveProperty('inactive', 15);
            expect(result).toHaveProperty('byRole');
            expect(result).toHaveProperty('verification');
            expect(result.verification.verified).toBe(70);
            expect(result.verification.unverified).toBe(10);
        });
    });

    describe('getAllPosts', () => {
        const mockPosts = [
            {
                id: 'post-1',
                content: 'Test post',
                author: { firstName: 'John', lastName: 'Doe' },
                comments: [],
                reactions: [],
                shares: [],
                get: jest.fn(() => ({
                    id: 'post-1',
                    content: 'Test post',
                    author: { firstName: 'John', lastName: 'Doe' },
                    comments: [],
                    reactions: [],
                    shares: []
                }))
            }
        ];

        beforeEach(() => {
            mockDbManager.models.Post.findAndCountAll.mockResolvedValue({
                count: 1,
                rows: mockPosts
            });
        });

        it('should get all posts with pagination', async () => {
            // Act
            const result = await adminService.getAllPosts(1, 10);

            // Assert
            expect(mockDbManager.models.Post.findAndCountAll).toHaveBeenCalledWith(expect.objectContaining({
                limit: 10,
                offset: 0,
                order: [['created_at', 'DESC']]
            }));
            expect(result).toHaveProperty('data');
            expect(result).toHaveProperty('pagination');
        });
    });

    describe('getContentStats', () => {
        beforeEach(() => {
            mockDbManager.models.Post.count
                .mockResolvedValueOnce(100) // total posts
                .mockResolvedValueOnce(90)  // active posts
                .mockResolvedValueOnce(10)  // deleted posts
                .mockResolvedValueOnce(50)  // with media
                .mockResolvedValueOnce(40); // without media
            mockDbManager.models.Comment.count.mockResolvedValue(200);
            mockDbManager.models.Reaction.count.mockResolvedValue(500);
            mockDbManager.models.Share.count.mockResolvedValue(30);
            mockDbManager.models.Post.findAll
                .mockResolvedValueOnce([
                    { visibility: 'public', count: '60' },
                    { visibility: 'private', count: '20' },
                    { visibility: 'connections', count: '10' }
                ]);
            mockDbManager.models.Reaction.findAll.mockResolvedValue([
                { type: 'like', count: '300' },
                { type: 'love', count: '150' },
                { type: 'laugh', count: '50' }
            ]);
        });

        it('should get content statistics', async () => {
            // Act
            const result = await adminService.getContentStats();

            // Assert
            expect(result.posts.total).toBe(100);
            expect(result.posts.active).toBe(90);
            expect(result.posts.deleted).toBe(10);
            expect(result.comments).toBe(200);
            expect(result.reactions.total).toBe(500);
            expect(result.shares).toBe(30);
            expect(result.visibility.public).toBe(60);
            expect(result.media.withMedia).toBe(50);
            expect(result.media.withoutMedia).toBe(40);
        });
    });
});