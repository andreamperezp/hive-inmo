import { jest } from '@jest/globals';

// Mock del notification service
const mockNotificationService = {
    postLike: jest.fn(),
    communityPostLike: jest.fn()
};

// Mock de todas las dependencias
const mockDbManager = {
    models: {
        Reaction: {
            findAll: jest.fn(),
            findOne: jest.fn(),
            create: jest.fn(),
            update: jest.fn()
        },
        Post: {
            findOne: jest.fn()
        },
        Comment: {
            findOne: jest.fn()
        },
        Share: {
            findOne: jest.fn()
        },
        User: {
            findByPk: jest.fn()
        },
        Community: {
            findByPk: jest.fn()
        }
    }
};

// Mock de módulos
jest.unstable_mockModule('../../../src/database/manager.js', () => ({
    default: mockDbManager
}));

jest.unstable_mockModule('../../../src/app/services/notificationService.js', () => ({
    default: mockNotificationService
}));

// Importar el service después de los mocks
const { default: reactionService } = await import('../../../src/app/services/reactionService.js');

describe('ReactionService Unit Tests', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        // Reset notification service mocks
        mockNotificationService.postLike.mockClear();
        mockNotificationService.communityPostLike.mockClear();
    });

    describe('getPostReactions', () => {
        const mockReactions = [
            { id: 'reaction-1', type: 'like', userId: 'user-1', user: { id: 'user-1', firstName: 'John' } },
            { id: 'reaction-2', type: 'love', userId: 'user-2', user: { id: 'user-2', firstName: 'Jane' } }
        ];

        beforeEach(() => {
            mockDbManager.models.Reaction.findAll.mockResolvedValue(mockReactions);
        });

        it('should get post reactions successfully', async () => {
            // Arrange
            const postId = 'post-id';

            // Act
            const result = await reactionService.getPostReactions(postId);

            // Assert
            expect(mockDbManager.models.Reaction.findAll).toHaveBeenCalledWith({
                where: { postId: 'post-id' },
                include: [{ model: mockDbManager.models.User, as: 'user', attributes: ['id', 'firstName', 'lastName'] }],
                order: [['created_at', 'DESC']]
            });
            expect(result).toEqual(mockReactions);
        });
    });

    describe('getCommentReactions', () => {
        const mockReactions = [
            { id: 'reaction-1', type: 'like', userId: 'user-1' }
        ];

        beforeEach(() => {
            mockDbManager.models.Reaction.findAll.mockResolvedValue(mockReactions);
        });

        it('should get comment reactions successfully', async () => {
            // Arrange
            const commentId = 'comment-id';

            // Act
            const result = await reactionService.getCommentReactions(commentId);

            // Assert
            expect(mockDbManager.models.Reaction.findAll).toHaveBeenCalledWith({
                where: { commentId: 'comment-id' },
                include: [{ model: mockDbManager.models.User, as: 'user', attributes: ['id', 'firstName', 'lastName'] }],
                order: [['created_at', 'DESC']]
            });
            expect(result).toEqual(mockReactions);
        });
    });

    describe('getShareReactions', () => {
        const mockReactions = [
            { id: 'reaction-1', type: 'laugh', userId: 'user-1' }
        ];

        beforeEach(() => {
            mockDbManager.models.Reaction.findAll.mockResolvedValue(mockReactions);
        });

        it('should get share reactions successfully', async () => {
            // Arrange
            const shareId = 'share-id';

            // Act
            const result = await reactionService.getShareReactions(shareId);

            // Assert
            expect(mockDbManager.models.Reaction.findAll).toHaveBeenCalledWith({
                where: { shareId: 'share-id' },
                include: [{ model: mockDbManager.models.User, as: 'user', attributes: ['id', 'firstName', 'lastName'] }],
                order: [['created_at', 'DESC']]
            });
            expect(result).toEqual(mockReactions);
        });
    });

    describe('togglePostReaction', () => {
        const mockPost = { id: 'post-id', isDeleted: false };
        const mockReaction = {
            id: 'reaction-id',
            postId: 'post-id',
            userId: 'user-id',
            type: 'like',
            isDeleted: false,
            update: jest.fn()
        };

        beforeEach(() => {
            mockDbManager.models.Post.findOne.mockResolvedValue(mockPost);
            mockReaction.update.mockResolvedValue(mockReaction);
        });

        it('should create new reaction when none exists', async () => {
            // Arrange
            const postId = 'post-id';
            const userId = 'user-id';
            const type = 'like';
            const mockUser = { firstName: 'John', lastName: 'Doe' };

            mockDbManager.models.Reaction.findOne.mockResolvedValue(null);
            mockDbManager.models.Reaction.create.mockResolvedValue(mockReaction);
            mockDbManager.models.User.findByPk.mockResolvedValue(mockUser);

            // Act
            const result = await reactionService.togglePostReaction(postId, userId, type);

            // Assert
            expect(mockDbManager.models.Post.findOne).toHaveBeenCalledWith({
                where: { id: postId, isDeleted: false }
            });
            expect(mockDbManager.models.Reaction.create).toHaveBeenCalledWith({
                postId,
                userId,
                type,
                isDeleted: false
            });
            expect(result).toEqual(mockReaction);
        });

        it('should send notification when creating reaction for different user', async () => {
            // Arrange
            const postId = 'post-id';
            const userId = 'user-id';
            const type = 'like';
            const mockUser = { firstName: 'John', lastName: 'Doe' };
            const postWithDifferentUser = { ...mockPost, userId: 'different-user-id' };

            mockDbManager.models.Post.findOne.mockResolvedValue(postWithDifferentUser);
            mockDbManager.models.Reaction.findOne.mockResolvedValue(null);
            mockDbManager.models.Reaction.create.mockResolvedValue(mockReaction);
            mockDbManager.models.User.findByPk.mockResolvedValue(mockUser);

            // Act
            await reactionService.togglePostReaction(postId, userId, type);

            // Assert
            expect(mockDbManager.models.User.findByPk).toHaveBeenCalledWith(userId, { attributes: ['firstName', 'lastName'] });
            expect(mockNotificationService.postLike).toHaveBeenCalledWith(
                'different-user-id',
                'John Doe',
                userId,
                postId
            );
        });

        it('should not send notification when reacting to own post', async () => {
            // Arrange
            const postId = 'post-id';
            const userId = 'user-id';
            const type = 'like';
            const ownPost = { ...mockPost, userId: 'user-id' };

            mockDbManager.models.Post.findOne.mockResolvedValue(ownPost);
            mockDbManager.models.Reaction.findOne.mockResolvedValue(null);
            mockDbManager.models.Reaction.create.mockResolvedValue(mockReaction);

            // Act
            await reactionService.togglePostReaction(postId, userId, type);

            // Assert
            expect(mockNotificationService.postLike).not.toHaveBeenCalled();
        });

        it('should send community notification for community post', async () => {
            // Arrange
            const postId = 'post-id';
            const userId = 'user-id';
            const type = 'like';
            const mockUser = { firstName: 'John', lastName: 'Doe' };
            const mockCommunity = { name: 'Test Community' };
            const communityPost = { ...mockPost, userId: 'different-user-id', communityId: 'community-id' };

            mockDbManager.models.Post.findOne.mockResolvedValue(communityPost);
            mockDbManager.models.Community.findByPk.mockResolvedValue(mockCommunity);
            mockDbManager.models.Reaction.findOne.mockResolvedValue(null);
            mockDbManager.models.Reaction.create.mockResolvedValue(mockReaction);
            mockDbManager.models.User.findByPk.mockResolvedValue(mockUser);

            // Act
            await reactionService.togglePostReaction(postId, userId, type);

            // Assert
            expect(mockDbManager.models.Community.findByPk).toHaveBeenCalledWith('community-id', { attributes: ['name'] });
            expect(mockNotificationService.communityPostLike).toHaveBeenCalledWith(
                'different-user-id',
                'John Doe',
                userId,
                postId,
                'Test Community',
                'community-id'
            );
        });

        it('should reactivate deleted reaction', async () => {
            // Arrange
            const postId = 'post-id';
            const userId = 'user-id';
            const type = 'love';
            const mockUser = { firstName: 'John', lastName: 'Doe' };
            const postWithDifferentUser = { ...mockPost, userId: 'different-user-id' };

            const deletedReaction = { ...mockReaction, isDeleted: true, update: jest.fn() };
            mockDbManager.models.Post.findOne.mockResolvedValue(postWithDifferentUser);
            mockDbManager.models.Reaction.findOne.mockResolvedValue(deletedReaction);
            mockDbManager.models.User.findByPk.mockResolvedValue(mockUser);
            deletedReaction.update.mockResolvedValue(deletedReaction);

            // Act
            const result = await reactionService.togglePostReaction(postId, userId, type);

            // Assert
            expect(deletedReaction.update).toHaveBeenCalledWith({
                type: 'love',
                isDeleted: false
            });
            expect(mockNotificationService.postLike).toHaveBeenCalledWith(
                'different-user-id',
                'John Doe',
                userId,
                postId
            );
        });

        it('should remove reaction when same type is toggled', async () => {
            // Arrange
            const postId = 'post-id';
            const userId = 'user-id';
            const type = 'like';

            mockDbManager.models.Reaction.findOne.mockResolvedValue(mockReaction);

            // Act
            const result = await reactionService.togglePostReaction(postId, userId, type);

            // Assert
            expect(mockReaction.update).toHaveBeenCalledWith({ isDeleted: true });
        });

        it('should change reaction type when different type is selected', async () => {
            // Arrange
            const postId = 'post-id';
            const userId = 'user-id';
            const type = 'love';

            mockDbManager.models.Reaction.findOne.mockResolvedValue(mockReaction);

            // Act
            const result = await reactionService.togglePostReaction(postId, userId, type);

            // Assert
            expect(mockReaction.update).toHaveBeenCalledWith({ type: 'love' });
        });

        it('should throw error for post not found', async () => {
            // Arrange
            mockDbManager.models.Post.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(reactionService.togglePostReaction('nonexistent-id', 'user-id', 'like')).rejects.toThrow('Post not found');
        });

        it('should handle unique constraint error', async () => {
            // Arrange
            const postId = 'post-id';
            const userId = 'user-id';
            const type = 'like';
            const mockUser = { firstName: 'John', lastName: 'Doe' };

            mockDbManager.models.Reaction.findOne.mockResolvedValueOnce(null);
            mockDbManager.models.User.findByPk.mockResolvedValue(mockUser);
            const uniqueError = new Error('Unique constraint violation');
            uniqueError.name = 'SequelizeUniqueConstraintError';
            mockDbManager.models.Reaction.create.mockRejectedValue(uniqueError);
            
            // Second call should return existing reaction
            mockDbManager.models.Reaction.findOne.mockResolvedValueOnce(mockReaction);

            // Act
            const result = await reactionService.togglePostReaction(postId, userId, type);

            // Assert
            expect(mockReaction.update).toHaveBeenCalledWith({ type: 'like', isDeleted: false });
        });
    });

    describe('removePostReaction', () => {
        it('should remove post reaction successfully', async () => {
            // Arrange
            const postId = 'post-id';
            const userId = 'user-id';

            mockDbManager.models.Reaction.update.mockResolvedValue([1]); // 1 affected row

            // Act
            const result = await reactionService.removePostReaction(postId, userId);

            // Assert
            expect(mockDbManager.models.Reaction.update).toHaveBeenCalledWith(
                { isDeleted: true },
                { where: { postId, userId, isDeleted: false } }
            );
            expect(result).toEqual({ success: true });
        });

        it('should throw error when reaction not found', async () => {
            // Arrange
            mockDbManager.models.Reaction.update.mockResolvedValue([0]); // 0 affected rows

            // Act & Assert
            await expect(reactionService.removePostReaction('post-id', 'user-id')).rejects.toThrow('Reaction not found');
        });
    });

    describe('toggleCommentReaction', () => {
        const mockComment = { id: 'comment-id', isDeleted: false };
        const mockReaction = {
            id: 'reaction-id',
            commentId: 'comment-id',
            userId: 'user-id',
            type: 'like',
            isDeleted: false,
            update: jest.fn()
        };

        beforeEach(() => {
            mockDbManager.models.Comment.findOne.mockResolvedValue(mockComment);
            mockReaction.update.mockResolvedValue(mockReaction);
        });

        it('should create new comment reaction when none exists', async () => {
            // Arrange
            const commentId = 'comment-id';
            const userId = 'user-id';
            const type = 'like';

            mockDbManager.models.Reaction.findOne.mockResolvedValue(null);
            mockDbManager.models.Reaction.create.mockResolvedValue(mockReaction);

            // Act
            const result = await reactionService.toggleCommentReaction(commentId, userId, type);

            // Assert
            expect(mockDbManager.models.Comment.findOne).toHaveBeenCalledWith({
                where: { id: commentId, isDeleted: false }
            });
            expect(mockDbManager.models.Reaction.create).toHaveBeenCalledWith({
                commentId,
                userId,
                type,
                isDeleted: false
            });
            expect(result).toEqual(mockReaction);
        });

        it('should throw error for comment not found', async () => {
            // Arrange
            mockDbManager.models.Comment.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(reactionService.toggleCommentReaction('nonexistent-id', 'user-id', 'like')).rejects.toThrow('Comment not found');
        });

        it('should toggle existing comment reaction', async () => {
            // Arrange
            const commentId = 'comment-id';
            const userId = 'user-id';
            const type = 'like';

            mockDbManager.models.Reaction.findOne.mockResolvedValue(mockReaction);

            // Act
            const result = await reactionService.toggleCommentReaction(commentId, userId, type);

            // Assert
            expect(mockReaction.update).toHaveBeenCalledWith({ isDeleted: true });
        });
    });

    describe('removeCommentReaction', () => {
        it('should remove comment reaction successfully', async () => {
            // Arrange
            const commentId = 'comment-id';
            const userId = 'user-id';

            mockDbManager.models.Reaction.update.mockResolvedValue([1]);

            // Act
            const result = await reactionService.removeCommentReaction(commentId, userId);

            // Assert
            expect(mockDbManager.models.Reaction.update).toHaveBeenCalledWith(
                { isDeleted: true },
                { where: { commentId, userId, isDeleted: false } }
            );
            expect(result).toEqual({ success: true });
        });

        it('should throw error when comment reaction not found', async () => {
            // Arrange
            mockDbManager.models.Reaction.update.mockResolvedValue([0]);

            // Act & Assert
            await expect(reactionService.removeCommentReaction('comment-id', 'user-id')).rejects.toThrow('Comment reaction not found');
        });
    });

    describe('toggleShareReaction', () => {
        const mockShare = { id: 'share-id', isDeleted: false };
        const mockReaction = {
            id: 'reaction-id',
            shareId: 'share-id',
            userId: 'user-id',
            type: 'like',
            isDeleted: false,
            update: jest.fn()
        };

        beforeEach(() => {
            mockDbManager.models.Share.findOne.mockResolvedValue(mockShare);
            mockReaction.update.mockResolvedValue(mockReaction);
        });

        it('should create new share reaction when none exists', async () => {
            // Arrange
            const shareId = 'share-id';
            const userId = 'user-id';
            const type = 'like';

            mockDbManager.models.Reaction.findOne.mockResolvedValue(null);
            mockDbManager.models.Reaction.create.mockResolvedValue(mockReaction);

            // Act
            const result = await reactionService.toggleShareReaction(shareId, userId, type);

            // Assert
            expect(mockDbManager.models.Share.findOne).toHaveBeenCalledWith({
                where: { id: shareId, isDeleted: false }
            });
            expect(mockDbManager.models.Reaction.create).toHaveBeenCalledWith({
                shareId,
                userId,
                type,
                isDeleted: false
            });
            expect(result).toEqual(mockReaction);
        });

        it('should throw error for share not found', async () => {
            // Arrange
            mockDbManager.models.Share.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(reactionService.toggleShareReaction('nonexistent-id', 'user-id', 'like')).rejects.toThrow('Share not found');
        });

        it('should change share reaction type', async () => {
            // Arrange
            const shareId = 'share-id';
            const userId = 'user-id';
            const type = 'love';

            mockDbManager.models.Reaction.findOne.mockResolvedValue(mockReaction);

            // Act
            const result = await reactionService.toggleShareReaction(shareId, userId, type);

            // Assert
            expect(mockReaction.update).toHaveBeenCalledWith({ type: 'love' });
        });

        it('should handle unique constraint error for share reaction', async () => {
            // Arrange
            const shareId = 'share-id';
            const userId = 'user-id';
            const type = 'like';

            mockDbManager.models.Reaction.findOne.mockResolvedValueOnce(null);
            const uniqueError = new Error('Unique constraint violation');
            uniqueError.name = 'SequelizeUniqueConstraintError';
            mockDbManager.models.Reaction.create.mockRejectedValue(uniqueError);
            
            // Second call should return existing reaction
            mockDbManager.models.Reaction.findOne.mockResolvedValueOnce(mockReaction);

            // Act
            const result = await reactionService.toggleShareReaction(shareId, userId, type);

            // Assert
            expect(mockReaction.update).toHaveBeenCalledWith({ type: 'like', isDeleted: false });
        });
    });

    describe('removeShareReaction', () => {
        it('should remove share reaction successfully', async () => {
            // Arrange
            const shareId = 'share-id';
            const userId = 'user-id';

            mockDbManager.models.Reaction.update.mockResolvedValue([1]);

            // Act
            const result = await reactionService.removeShareReaction(shareId, userId);

            // Assert
            expect(mockDbManager.models.Reaction.update).toHaveBeenCalledWith(
                { isDeleted: true },
                { where: { shareId, userId, isDeleted: false } }
            );
            expect(result).toEqual({ success: true });
        });

        it('should throw error when share reaction not found', async () => {
            // Arrange
            mockDbManager.models.Reaction.update.mockResolvedValue([0]);

            // Act & Assert
            await expect(reactionService.removeShareReaction('share-id', 'user-id')).rejects.toThrow('Share reaction not found');
        });
    });
});