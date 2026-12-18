import { jest } from '@jest/globals';

// Mock de todas las dependencias
const mockDbManager = {
    models: {
        Reply: {
            findAndCountAll: jest.fn(),
            findOne: jest.fn(),
            create: jest.fn()
        },
        ReplyReaction: {
            findAll: jest.fn(),
            findOne: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
            scope: jest.fn()
        },
        User: {
            findByPk: jest.fn()
        },
        Comment: {
            findOne: jest.fn()
        }
    }
};

const mockFormatters = {
    formatReplyResponse: jest.fn((reply, user) => ({
        id: reply.id,
        content: reply.content,
        author: { id: user.id, firstName: user.firstName }
    }))
};

// Mock de módulos
jest.unstable_mockModule('../../../src/database/manager.js', () => ({
    default: mockDbManager
}));

jest.unstable_mockModule('../../../src/app/utils/responseFormatter.js', () => mockFormatters);

// Importar el service después de los mocks
const { default: replyService } = await import('../../../src/app/services/replyService.js');

describe('ReplyService Unit Tests', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('getCommentReplies', () => {
        const mockReplies = [
            {
                id: 'reply-1',
                commentId: 'comment-id',
                userId: 'user-id',
                content: 'Test reply',
                get: jest.fn().mockReturnValue({
                    id: 'reply-1',
                    commentId: 'comment-id',
                    userId: 'user-id',
                    content: 'Test reply',
                    reactions: [
                        { userId: 'user-1', type: 'like' },
                        { userId: 'user-2', type: 'love' }
                    ]
                })
            }
        ];

        beforeEach(() => {
            // Mock del Comment para que exista
            mockDbManager.models.Comment.findOne.mockResolvedValue({
                id: 'comment-id',
                isDeleted: false
            });
            
            mockDbManager.models.Reply.findAndCountAll.mockResolvedValue({
                count: 1,
                rows: mockReplies
            });
        });

        it('should get comment replies with pagination', async () => {
            // Arrange
            const commentId = 'comment-id';
            const page = 1;
            const limit = 10;
            const currentUserId = 'user-1';

            // Act
            const result = await replyService.getCommentReplies(commentId, page, limit, currentUserId);

            // Assert
            expect(mockDbManager.models.Reply.findAndCountAll).toHaveBeenCalledWith({
                where: { commentId: 'comment-id', isDeleted: false },
                include: expect.any(Array),
                order: [['created_at', 'ASC']],
                limit: 10,
                offset: 0
            });
            expect(result).toHaveProperty('rows');
            expect(result).toHaveProperty('count');
            expect(result.count).toBe(1);
        });

        it('should process replies with reactions correctly', async () => {
            // Arrange
            const commentId = 'comment-id';
            const currentUserId = 'user-1';

            // Act
            const result = await replyService.getCommentReplies(commentId, 1, 10, currentUserId);

            // Assert
            expect(result.rows[0]).toHaveProperty('userReaction', 'like');
            expect(result.rows[0]).toHaveProperty('reactionCounts');
            expect(result.rows[0].reactionCounts.like).toBe(1);
            expect(result.rows[0].reactionCounts.love).toBe(1);
        });

        it('should handle no current user', async () => {
            // Arrange
            const commentId = 'comment-id';
            const currentUserId = null;

            // Act
            const result = await replyService.getCommentReplies(commentId, 1, 10, currentUserId);

            // Assert
            expect(result.rows[0].userReaction).toBeNull();
        });
    });

    describe('createReply', () => {
        const mockComment = { id: 'comment-id', isDeleted: false };
        const mockUser = { id: 'user-id', firstName: 'John', lastName: 'Doe', avatarUrl: null };
        const mockReply = { id: 'reply-id', commentId: 'comment-id', userId: 'user-id', content: 'New reply' };

        beforeEach(() => {
            mockDbManager.models.Comment.findOne.mockResolvedValue(mockComment);
            mockDbManager.models.Reply.create.mockResolvedValue(mockReply);
            mockDbManager.models.User.findByPk.mockResolvedValue(mockUser);
        });

        it('should create reply successfully', async () => {
            // Arrange
            const commentId = '550e8400-e29b-41d4-a716-446655440000'; // Valid UUID
            const userId = 'user-id';
            const content = 'Test reply content';

            // Act
            const result = await replyService.createReply(commentId, userId, content);

            // Assert
            expect(mockDbManager.models.Comment.findOne).toHaveBeenCalledWith({
                where: { id: commentId, isDeleted: false }
            });
            expect(mockDbManager.models.Reply.create).toHaveBeenCalledWith({
                commentId,
                userId,
                content
            });
            expect(mockFormatters.formatReplyResponse).toHaveBeenCalledWith(mockReply, mockUser);
        });

        it('should throw error for invalid UUID format', async () => {
            // Arrange
            const invalidId = 'invalid-uuid';
            const userId = 'user-id';
            const content = 'Test reply';

            // Act & Assert
            await expect(replyService.createReply(invalidId, userId, content)).rejects.toThrow('Invalid comment ID format');
        });

        it('should throw error when comment not found', async () => {
            // Arrange
            const commentId = '550e8400-e29b-41d4-a716-446655440000';
            const userId = 'user-id';
            const content = 'Test reply';

            mockDbManager.models.Comment.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(replyService.createReply(commentId, userId, content)).rejects.toThrow('Comment not found');
        });
    });

    describe('updateReply', () => {
        const mockReply = {
            id: 'reply-id',
            userId: 'user-id',
            content: 'Original content',
            update: jest.fn()
        };
        const mockUser = { id: 'user-id', firstName: 'John', lastName: 'Doe' };

        beforeEach(() => {
            mockDbManager.models.Reply.findOne.mockResolvedValue(mockReply);
            mockDbManager.models.User.findByPk.mockResolvedValue(mockUser);
            mockReply.update.mockResolvedValue({ ...mockReply, content: 'Updated content' });
        });

        it('should update reply successfully', async () => {
            // Arrange
            const replyId = 'reply-id';
            const userId = 'user-id';
            const content = 'Updated content';

            // Act
            const result = await replyService.updateReply(replyId, userId, content);

            // Assert
            expect(mockDbManager.models.Reply.findOne).toHaveBeenCalledWith({
                where: { id: replyId, isDeleted: false }
            });
            expect(mockReply.update).toHaveBeenCalledWith({ content });
            expect(mockFormatters.formatReplyResponse).toHaveBeenCalled();
        });

        it('should throw error for reply not found', async () => {
            // Arrange
            mockDbManager.models.Reply.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(replyService.updateReply('nonexistent-id', 'user-id', 'content')).rejects.toThrow('Reply not found or unauthorized');
        });

        it('should throw error for unauthorized user', async () => {
            // Arrange
            mockReply.userId = 'different-user-id';

            // Act & Assert
            await expect(replyService.updateReply('reply-id', 'user-id', 'content')).rejects.toThrow('Reply not found or unauthorized');
        });
    });

    describe('deleteReply', () => {
        const mockReply = {
            id: 'reply-id',
            userId: 'user-id',
            update: jest.fn()
        };

        beforeEach(() => {
            mockDbManager.models.Reply.findOne.mockResolvedValue(mockReply);
            mockReply.update.mockResolvedValue({ ...mockReply, isDeleted: true });
        });

        it('should delete reply successfully', async () => {
            // Arrange
            const replyId = 'reply-id';
            const userId = 'user-id';

            // Act
            const result = await replyService.deleteReply(replyId, userId);

            // Assert
            expect(mockDbManager.models.Reply.findOne).toHaveBeenCalledWith({
                where: { id: replyId, isDeleted: false }
            });
            expect(mockReply.update).toHaveBeenCalledWith({ isDeleted: true });
        });

        it('should throw error for reply not found', async () => {
            // Arrange
            mockDbManager.models.Reply.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(replyService.deleteReply('nonexistent-id', 'user-id')).rejects.toThrow('Reply not found or unauthorized');
        });

        it('should throw error for unauthorized user', async () => {
            // Arrange
            mockReply.userId = 'different-user-id';

            // Act & Assert
            await expect(replyService.deleteReply('reply-id', 'user-id')).rejects.toThrow('Reply not found or unauthorized');
        });
    });

    describe('getReplyReactions', () => {
        const mockReactions = [
            { id: 'reaction-1', type: 'like', userId: 'user-1', user: { id: 'user-1', firstName: 'John' } },
            { id: 'reaction-2', type: 'love', userId: 'user-2', user: { id: 'user-2', firstName: 'Jane' } }
        ];

        beforeEach(() => {
            mockDbManager.models.ReplyReaction.findAll.mockResolvedValue(mockReactions);
        });

        it('should get reply reactions successfully', async () => {
            // Arrange
            const replyId = 'reply-id';

            // Act
            const result = await replyService.getReplyReactions(replyId);

            // Assert
            expect(mockDbManager.models.ReplyReaction.findAll).toHaveBeenCalledWith({
                where: { replyId: 'reply-id', isDeleted: false },
                include: [{ model: mockDbManager.models.User, as: 'user', attributes: ['id', 'firstName', 'lastName'] }],
                order: [['created_at', 'DESC']]
            });
            expect(result).toEqual(mockReactions);
        });
    });

    describe('toggleReplyReaction', () => {
        const mockReply = { id: 'reply-id', isDeleted: false };
        const mockReaction = {
            id: 'reaction-id',
            replyId: 'reply-id',
            userId: 'user-id',
            type: 'like',
            isDeleted: false,
            update: jest.fn()
        };

        beforeEach(() => {
            mockDbManager.models.Reply.findOne.mockResolvedValue(mockReply);
            mockReaction.update.mockResolvedValue(mockReaction);
        });

        it('should create new reaction when none exists', async () => {
            // Arrange
            const replyId = 'reply-id';
            const userId = 'user-id';
            const type = 'like';

            mockDbManager.models.ReplyReaction.scope.mockReturnValue({
                findOne: jest.fn().mockResolvedValue(null)
            });
            mockDbManager.models.ReplyReaction.create.mockResolvedValue(mockReaction);

            // Act
            const result = await replyService.toggleReplyReaction(replyId, userId, type);

            // Assert
            expect(mockDbManager.models.Reply.findOne).toHaveBeenCalledWith({
                where: { id: replyId, isDeleted: false }
            });
            expect(mockDbManager.models.ReplyReaction.create).toHaveBeenCalledWith({
                replyId,
                userId,
                type,
                isDeleted: false
            });
            expect(result).toEqual(mockReaction);
        });

        it('should reactivate deleted reaction', async () => {
            // Arrange
            const replyId = 'reply-id';
            const userId = 'user-id';
            const type = 'love';

            const deletedReaction = { ...mockReaction, isDeleted: true, update: jest.fn() };
            mockDbManager.models.ReplyReaction.scope.mockReturnValue({
                findOne: jest.fn().mockResolvedValue(deletedReaction)
            });
            deletedReaction.update.mockResolvedValue(deletedReaction);

            // Act
            const result = await replyService.toggleReplyReaction(replyId, userId, type);

            // Assert
            expect(deletedReaction.update).toHaveBeenCalledWith({
                type: 'love',
                isDeleted: false
            });
        });

        it('should remove reaction when same type is toggled', async () => {
            // Arrange
            const replyId = 'reply-id';
            const userId = 'user-id';
            const type = 'like';

            mockDbManager.models.ReplyReaction.scope.mockReturnValue({
                findOne: jest.fn().mockResolvedValue(mockReaction)
            });

            // Act
            const result = await replyService.toggleReplyReaction(replyId, userId, type);

            // Assert
            expect(mockReaction.update).toHaveBeenCalledWith({ isDeleted: true });
        });

        it('should change reaction type when different type is selected', async () => {
            // Arrange
            const replyId = 'reply-id';
            const userId = 'user-id';
            const type = 'love';

            mockDbManager.models.ReplyReaction.scope.mockReturnValue({
                findOne: jest.fn().mockResolvedValue(mockReaction)
            });

            // Act
            const result = await replyService.toggleReplyReaction(replyId, userId, type);

            // Assert
            expect(mockReaction.update).toHaveBeenCalledWith({ type: 'love' });
        });

        it('should throw error for reply not found', async () => {
            // Arrange
            mockDbManager.models.Reply.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(replyService.toggleReplyReaction('nonexistent-id', 'user-id', 'like')).rejects.toThrow('Reply not found');
        });
    });

    describe('removeReplyReaction', () => {
        it('should remove reply reaction successfully', async () => {
            // Arrange
            const replyId = 'reply-id';
            const userId = 'user-id';

            mockDbManager.models.ReplyReaction.update.mockResolvedValue([1]); // 1 affected row

            // Act
            const result = await replyService.removeReplyReaction(replyId, userId);

            // Assert
            expect(mockDbManager.models.ReplyReaction.update).toHaveBeenCalledWith(
                { isDeleted: true },
                { where: { replyId, userId, isDeleted: false } }
            );
            expect(result).toEqual({ success: true });
        });

        it('should throw error when reaction not found', async () => {
            // Arrange
            mockDbManager.models.ReplyReaction.update.mockResolvedValue([0]); // 0 affected rows

            // Act & Assert
            await expect(replyService.removeReplyReaction('reply-id', 'user-id')).rejects.toThrow('Reply reaction not found');
        });
    });
});