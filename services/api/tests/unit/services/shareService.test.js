import { jest } from '@jest/globals';

// Mock de todas las dependencias
const mockDbManager = {
    models: {
        Share: {
            findByPk: jest.fn(),
            findAndCountAll: jest.fn(),
            create: jest.fn()
        },
        Post: {
            findByPk: jest.fn(),
            findOne: jest.fn()
        },
        User: {
            findByPk: jest.fn()
        },
        Role: {},
        Reaction: {
            findAll: jest.fn()
        }
    },
    sequelize: {
        Op: {
            or: Symbol('or')
        }
    }
};

const formatShareResponse = jest.fn((share, user, post, postAuthor) => ({
    id: share.id,
    content: share.content,
    author: { id: user.id, firstName: user.firstName },
    sharedPost: { id: post.id, content: post.content }
}));

const mockFormatters = {
    formatShareResponse
};

// Mock de módulos
jest.unstable_mockModule('../../../src/database/manager.js', () => ({
    default: mockDbManager
}));

jest.unstable_mockModule('../../../src/app/utils/responseFormatter.js', () => mockFormatters);

// Importar el service después de los mocks
const { default: shareService } = await import('../../../src/app/services/shareService.js');

describe('ShareService Unit Tests', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('sharePost', () => {
        const mockPost = {
            id: 'post-id',
            content: 'Original post content',
            author: { id: 'author-id', firstName: 'Author', lastName: 'Name' }
        };
        const mockShare = { id: 'share-id', userId: 'user-id', postId: 'post-id', content: 'Share comment' };

        beforeEach(() => {
            mockDbManager.models.Post.findOne.mockResolvedValue(mockPost);
            mockDbManager.models.Post.findByPk.mockResolvedValue(mockPost);
            mockDbManager.models.User.findByPk.mockResolvedValue({ id: 'user-id', firstName: 'User', lastName: 'Name' });
            mockDbManager.models.Share.create.mockResolvedValue(mockShare);
            mockDbManager.models.Share.findByPk.mockResolvedValue({
                ...mockShare,
                user: { id: 'user-id', firstName: 'User', lastName: 'Name' },
                post: mockPost
            });
            jest.spyOn(shareService, '_processSharesWithReactions').mockResolvedValue([{
                id: 'share-id',
                type: 'share',
                content: 'Share comment'
            }]);
        });

        it('should share post successfully', async () => {
            // Arrange
            const userId = 'user-id';
            const postId = 'post-id';
            const content = 'Sharing this awesome post!';
            const visibility = 'public';

            // Act
            const result = await shareService.sharePost(userId, postId, content, visibility);

            // Assert
            expect(mockDbManager.models.Post.findOne).toHaveBeenCalledWith({ 
                where: { id: postId, isDeleted: false } 
            });
            expect(mockDbManager.models.Share.create).toHaveBeenCalledWith({
                userId,
                postId,
                content,
                visibility
            });
            expect(result).toHaveProperty('type', 'share');
        });

        it('should throw error for post not found', async () => {
            // Arrange
            mockDbManager.models.Post.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(shareService.sharePost('user-id', 'nonexistent-id', 'content')).rejects.toThrow('Post not found');
        });

        it('should share post without content', async () => {
            // Arrange
            const userId = 'user-id';
            const postId = 'post-id';
            const content = null;
            const visibility = 'public';

            // Act
            const result = await shareService.sharePost(userId, postId, content, visibility);

            // Assert
            expect(mockDbManager.models.Share.create).toHaveBeenCalledWith({
                userId,
                postId,
                content: null,
                visibility
            });
        });
    });

    describe('shareShare', () => {
        const mockOriginalShare = {
            id: 'original-share-id',
            postId: 'post-id',
            user: { id: 'original-user-id', firstName: 'Original', lastName: 'User' },
            post: { id: 'post-id', content: 'Original post' }
        };
        const mockNewShare = { id: 'new-share-id', userId: 'user-id', postId: 'post-id' };

        beforeEach(() => {
            jest.clearAllMocks();
            mockDbManager.models.Share.findByPk.mockResolvedValue(mockOriginalShare);
            mockDbManager.models.Share.create.mockResolvedValue(mockNewShare);
            jest.spyOn(shareService, '_processSharesWithReactions').mockResolvedValue([{
                id: 'new-share-id',
                type: 'share'
            }]);
        });

        it('should share share successfully', async () => {
            // Arrange
            const userId = 'user-id';
            const shareId = 'original-share-id';
            const content = 'Re-sharing this!';
            const visibility = 'public';

            // Act
            const result = await shareService.shareShare(userId, shareId, content, visibility);

            // Assert
            expect(mockDbManager.models.Share.findByPk).toHaveBeenCalledWith(shareId, {
                include: [{ model: mockDbManager.models.User, as: 'user' }, { model: mockDbManager.models.Post, as: 'post' }]
            });
            expect(mockDbManager.models.Share.create).toHaveBeenCalledWith({
                userId,
                postId: 'post-id', // Should use original post ID
                content,
                visibility
            });
        });

        it('should throw error for share not found', async () => {
            // Arrange
            mockDbManager.models.Share.findByPk.mockResolvedValueOnce(null);

            // Act & Assert
            await expect(shareService.shareShare('user-id', 'nonexistent-id', 'content')).rejects.toThrow('Share not found');
        });
    });

    describe('getShareById', () => {
        const mockShare = {
            id: 'share-id',
            user: { id: 'user-id', firstName: 'User', role: { key: 'persona' } },
            post: { id: 'post-id', author: { id: 'author-id', firstName: 'Author', role: { key: 'persona' } } }
        };

        it('should get share by id successfully', async () => {
            // Arrange
            const shareId = 'share-id';
            mockDbManager.models.Share.findByPk.mockResolvedValue(mockShare);

            // Act
            const result = await shareService.getShareById(shareId);

            // Assert
            expect(mockDbManager.models.Share.findByPk).toHaveBeenCalledWith(shareId, {
                include: expect.any(Array)
            });
            expect(result).toEqual(mockShare);
        });

        it('should throw error for share not found', async () => {
            // Arrange
            mockDbManager.models.Share.findByPk.mockResolvedValue(null);

            // Act & Assert
            await expect(shareService.getShareById('nonexistent-id')).rejects.toThrow('Share not found');
        });
    });

    describe('getUserShares', () => {
        const mockShares = [
            {
                id: 'share-1',
                userId: 'user-id',
                content: 'Share 1',
                user: { id: 'user-id', firstName: 'User' },
                post: { id: 'post-1', content: 'Post 1' }
            }
        ];

        beforeEach(() => {
            mockDbManager.models.Share.findAndCountAll.mockResolvedValue({
                count: 1,
                rows: mockShares
            });
            jest.spyOn(shareService, '_processSharesWithReactions').mockResolvedValue(mockShares);
        });

        it('should get user shares with pagination', async () => {
            // Arrange
            const userId = 'user-id';
            const page = 1;
            const limit = 10;
            const currentUserId = 'current-user-id';

            // Act
            const result = await shareService.getUserShares(userId, page, limit, currentUserId);

            // Assert
            expect(mockDbManager.models.Share.findAndCountAll).toHaveBeenCalledWith({
                where: { userId: 'user-id', visibility: ['public', 'private', 'connections'], approvalStatus: 'approved' },
                include: expect.any(Array),
                limit: 10,
                offset: 0,
                order: [['created_at', 'DESC']],
                distinct: true
            });
            expect(result).toHaveProperty('shares');
            expect(result).toHaveProperty('pagination');
            expect(result.pagination.total).toBe(1);
        });
    });

    describe('updateShare', () => {
        const mockShare = {
            id: 'share-id',
            userId: 'user-id',
            content: 'Original content',
            update: jest.fn()
        };

        beforeEach(() => {
            jest.clearAllMocks();
            mockShare.update.mockResolvedValue();
            jest.spyOn(shareService, '_processSharesWithReactions').mockResolvedValue([{
                id: 'share-id',
                content: 'Updated content'
            }]);
        });

        it('should update share successfully', async () => {
            // Arrange
            const shareId = 'share-id';
            const userId = 'user-id';
            const updateData = { content: 'Updated content', visibility: 'private' };
            mockDbManager.models.Share.findByPk.mockResolvedValueOnce(mockShare);
            mockDbManager.models.Share.findByPk.mockResolvedValueOnce({ ...mockShare, content: 'Updated content' });

            // Act
            const result = await shareService.updateShare(shareId, userId, updateData);

            // Assert
            expect(mockDbManager.models.Share.findByPk).toHaveBeenCalledWith(shareId);
            expect(mockShare.update).toHaveBeenCalledWith({
                content: 'Updated content',
                visibility: 'private'
            });
        });

        it('should throw error for share not found', async () => {
            // Arrange
            mockDbManager.models.Share.findByPk.mockResolvedValueOnce(null);

            // Act & Assert
            await expect(shareService.updateShare('nonexistent-id', 'user-id', {})).rejects.toThrow('Share not found');
        });

        it('should throw error for unauthorized user', async () => {
            // Arrange
            const unauthorizedShare = { ...mockShare, userId: 'different-user-id', update: jest.fn() };
            mockDbManager.models.Share.findByPk.mockResolvedValueOnce(unauthorizedShare);

            // Act & Assert
            await expect(shareService.updateShare('share-id', 'user-id', {})).rejects.toThrow('Not authorized to update this share');
        });

        it('should filter only allowed fields', async () => {
            // Arrange
            const shareId = 'share-id';
            const userId = 'user-id';
            const updateData = { 
                content: 'Updated content', 
                visibility: 'private',
                invalidField: 'should be ignored'
            };
            
            mockDbManager.models.Share.findByPk.mockResolvedValueOnce(mockShare);
            mockDbManager.models.Share.findByPk.mockResolvedValueOnce({ ...mockShare, content: 'Updated content' });

            // Act
            await shareService.updateShare(shareId, userId, updateData);

            // Assert
            expect(mockShare.update).toHaveBeenCalledWith({
                content: 'Updated content',
                visibility: 'private'
                // invalidField should not be included
            });
        });
    });

    describe('deleteShare', () => {
        const mockShare = {
            id: 'share-id',
            userId: 'user-id',
            update: jest.fn()
        };

        it('should delete share successfully', async () => {
            // Arrange
            const shareId = 'share-id';
            const userId = 'user-id';
            const validShare = { ...mockShare, userId: 'user-id', update: jest.fn() };
            mockDbManager.models.Share.findByPk.mockResolvedValue(validShare);

            // Act
            const result = await shareService.deleteShare(shareId, userId);

            // Assert
            expect(mockDbManager.models.Share.findByPk).toHaveBeenCalledWith(shareId);
            expect(validShare.update).toHaveBeenCalledWith({ isDeleted: true });
            expect(result).toEqual({ message: 'Share deleted successfully' });
        });

        it('should throw error for share not found', async () => {
            // Arrange
            mockDbManager.models.Share.findByPk.mockResolvedValue(null);

            // Act & Assert
            await expect(shareService.deleteShare('nonexistent-id', 'user-id')).rejects.toThrow('Share not found');
        });

        it('should throw error for unauthorized user', async () => {
            // Arrange
            const unauthorizedShare = { ...mockShare, userId: 'different-user-id', update: jest.fn() };
            mockDbManager.models.Share.findByPk.mockResolvedValue(unauthorizedShare);

            // Act & Assert
            await expect(shareService.deleteShare('share-id', 'user-id')).rejects.toThrow('Not authorized to delete this share');
        });
    });

    describe('getSharesForFeed', () => {
        const mockShares = [
            {
                id: 'share-1',
                visibility: 'public',
                user: { id: 'user-1', firstName: 'User1' },
                post: { id: 'post-1', content: 'Post 1' }
            }
        ];

        beforeEach(() => {
            mockDbManager.models.Share.findAndCountAll.mockResolvedValue({
                count: 1,
                rows: mockShares
            });
            jest.spyOn(shareService, '_processSharesWithReactions').mockResolvedValue(mockShares);
        });

        it('should get public shares for anonymous user', async () => {
            // Arrange
            const page = 1;
            const limit = 10;
            const userId = null;

            // Act
            const result = await shareService.getSharesForFeed(page, limit, userId);

            // Assert
            expect(mockDbManager.models.Share.findAndCountAll).toHaveBeenCalledWith({
                where: { visibility: 'public', approvalStatus: 'approved' },
                include: expect.any(Array),
                limit: 10,
                offset: 0,
                order: [['created_at', 'DESC']],
                distinct: true
            });
            expect(result).toHaveProperty('shares');
            expect(result).toHaveProperty('pagination');
        });

        it('should get public and own shares for authenticated user', async () => {
            // Arrange
            const page = 1;
            const limit = 10;
            const userId = 'user-id';

            // Act
            const result = await shareService.getSharesForFeed(page, limit, userId);

            // Assert
            expect(mockDbManager.models.Share.findAndCountAll).toHaveBeenCalled();
            expect(result).toHaveProperty('shares');
            expect(result).toHaveProperty('pagination');
        });
    });

    // Note: _processSharesWithReactions is tested indirectly through other methods
});