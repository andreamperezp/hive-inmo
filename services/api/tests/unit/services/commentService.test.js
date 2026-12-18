import { jest } from '@jest/globals';

// Mock de todas las dependencias
const mockDbManager = {
    models: {
        Comment: {
            findAndCountAll: jest.fn(),
            findOne: jest.fn(),
            create: jest.fn()
        },
        Reaction: {
            findAll: jest.fn()
        },
        Reply: {
            findOne: jest.fn()
        },
        ReplyReaction: {},
        User: {
            findByPk: jest.fn()
        },
        Post: {
            findOne: jest.fn()
        },
        Share: {
            findOne: jest.fn()
        },
        Community: {}
    }
};

const mockFormatters = {
    formatCommentResponse: jest.fn((comment, user, reactions = [], userReaction = null) => ({
        id: comment.id,
        content: comment.content,
        author: { id: user.id, firstName: user.firstName },
        replies: []
    }))
};

// Mock de módulos
jest.unstable_mockModule('../../../src/database/manager.js', () => ({
    default: mockDbManager
}));

jest.unstable_mockModule('../../../src/app/utils/responseFormatter.js', () => mockFormatters);

// Mock sequelize
const mockSequelize = {
    query: jest.fn().mockResolvedValue([]),
    QueryTypes: {
        SELECT: 'SELECT'
    }
};

jest.unstable_mockModule('../../../src/database/connection.js', () => ({
    sequelize: mockSequelize
}));

// Importar el service después de los mocks
const { default: commentService } = await import('../../../src/app/services/commentService.js');

describe('CommentService Unit Tests', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('getPostComments', () => {
        const mockComments = [
            {
                id: 'comment-1',
                postId: 'post-id',
                userId: 'user-id',
                content: 'Test comment',
                created_at: '2024-01-01',
                author: { id: 'user-id', firstName: 'John', lastName: 'Doe', avatarUrl: null },
                replies: []
            }
        ];

        beforeEach(() => {
            mockDbManager.models.Comment.findAndCountAll.mockResolvedValue({
                count: 1,
                rows: mockComments
            });
            mockDbManager.models.Reaction.findAll.mockResolvedValue([]);
        });

        it('should get post comments with pagination', async () => {
            // Arrange
            const postId = 'post-id';
            const page = 1;
            const limit = 10;
            const currentUserId = 'current-user-id';

            // Act
            const result = await commentService.getPostComments(postId, page, limit, currentUserId);

            // Assert
            expect(mockDbManager.models.Comment.findAndCountAll).toHaveBeenCalledWith({
                where: { postId: 'post-id', shareId: null, isDeleted: false },
                include: expect.any(Array),
                order: [['created_at', 'DESC']],
                limit: 10,
                offset: 0,
                distinct: true
            });
            expect(mockDbManager.models.Reaction.findAll).toHaveBeenCalled();
            expect(result).toHaveProperty('rows');
            expect(result).toHaveProperty('count');
            expect(result.count).toBe(1);
        });

        it('should format comments with reactions and replies', async () => {
            // Arrange
            const postId = 'post-id';
            const mockReactions = [
                { commentId: 'comment-1', userId: 'user-1', type: 'like' },
                { commentId: 'comment-1', userId: 'user-2', type: 'love' }
            ];
            mockDbManager.models.Reaction.findAll.mockResolvedValue(mockReactions);
            mockSequelize.query.mockResolvedValue([]); // Mock replies query

            // Act
            const result = await commentService.getPostComments(postId, 1, 10, 'user-1');

            // Assert
            expect(result.rows).toHaveLength(1);
            expect(result.rows[0]).toHaveProperty('replies');
        });
    });

    describe('getShareComments', () => {
        const mockComments = [
            {
                id: 'comment-1',
                shareId: 'share-id',
                userId: 'user-id',
                content: 'Share comment',
                created_at: '2024-01-01',
                author: { id: 'user-id', firstName: 'Jane', lastName: 'Smith', avatarUrl: null },
                replies: []
            }
        ];

        beforeEach(() => {
            mockDbManager.models.Comment.findAndCountAll.mockResolvedValue({
                count: 1,
                rows: mockComments
            });
            mockDbManager.models.Reaction.findAll.mockResolvedValue([]);
        });

        it('should get share comments with pagination', async () => {
            // Arrange
            const shareId = 'share-id';
            const page = 1;
            const limit = 10;

            // Act
            const result = await commentService.getShareComments(shareId, page, limit);

            // Assert
            expect(mockDbManager.models.Comment.findAndCountAll).toHaveBeenCalledWith({
                where: { shareId: 'share-id', isDeleted: false },
                include: expect.any(Array),
                order: [['created_at', 'DESC']],
                limit: 10,
                offset: 0,
                distinct: true
            });
            expect(result).toHaveProperty('rows');
            expect(result).toHaveProperty('count');
            expect(result.count).toBe(1);
        });
    });

    describe('createComment', () => {
        const mockUser = { id: 'user-id', firstName: 'John', lastName: 'Doe', avatarUrl: null };
        const mockComment = { id: 'comment-id', userId: 'user-id', content: 'New comment' };

        beforeEach(() => {
            mockDbManager.models.Comment.create.mockResolvedValue(mockComment);
            mockDbManager.models.User.findByPk.mockResolvedValue(mockUser);
        });

        it('should create comment for post successfully', async () => {
            // Arrange
            const targetId = '550e8400-e29b-41d4-a716-446655440000'; // Valid UUID
            const userId = 'user-id';
            const content = 'Test comment content';

            mockDbManager.models.Post.findOne.mockResolvedValue({ id: targetId, isDeleted: false });
            mockDbManager.models.Reply.findOne.mockResolvedValue(null);
            mockDbManager.models.Share.findOne.mockResolvedValue(null);

            // Act
            const result = await commentService.createComment(targetId, userId, content);

            // Assert
            expect(mockDbManager.models.Post.findOne).toHaveBeenCalledWith({
                where: { id: targetId, isDeleted: false },
                include: [{ 
                    model: mockDbManager.models.Community, 
                    as: 'community', 
                    attributes: ['name'],
                    required: false 
                }]
            });
            expect(mockDbManager.models.Comment.create).toHaveBeenCalledWith({
                postId: targetId,
                userId,
                content
            });
            expect(mockFormatters.formatCommentResponse).toHaveBeenCalledWith(mockComment, mockUser, [], null);
        });

        it('should throw error when no post or share found', async () => {
            // Arrange
            const targetId = '550e8400-e29b-41d4-a716-446655440000';
            const userId = 'user-id';
            const content = 'Reply comment';

            mockDbManager.models.Post.findOne.mockResolvedValue(null);
            mockDbManager.models.Share.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(commentService.createComment(targetId, userId, content)).rejects.toThrow('Post, reply or share not found');
        });

        it('should create comment for share successfully', async () => {
            // Arrange
            const targetId = '550e8400-e29b-41d4-a716-446655440000';
            const userId = 'user-id';
            const content = 'Share comment';

            mockDbManager.models.Post.findOne.mockResolvedValue(null);
            mockDbManager.models.Reply.findOne.mockResolvedValue(null);
            mockDbManager.models.Share.findOne.mockResolvedValue({ id: targetId, isDeleted: false });

            // Act
            const result = await commentService.createComment(targetId, userId, content);

            // Assert
            expect(mockDbManager.models.Comment.create).toHaveBeenCalledWith({
                shareId: targetId,
                userId,
                content
            });
        });

        it('should throw error for invalid UUID format', async () => {
            // Arrange
            const invalidId = 'invalid-uuid';
            const userId = 'user-id';
            const content = 'Test comment';

            // Act & Assert
            await expect(commentService.createComment(invalidId, userId, content)).rejects.toThrow('Invalid ID format');
        });

        it('should throw error when target not found', async () => {
            // Arrange
            const targetId = '550e8400-e29b-41d4-a716-446655440000';
            const userId = 'user-id';
            const content = 'Test comment';

            mockDbManager.models.Post.findOne.mockResolvedValue(null);
            mockDbManager.models.Reply.findOne.mockResolvedValue(null);
            mockDbManager.models.Share.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(commentService.createComment(targetId, userId, content)).rejects.toThrow('Post, reply or share not found');
        });
    });

    describe('updateComment', () => {
        const mockComment = {
            id: 'comment-id',
            userId: 'user-id',
            content: 'Original content',
            update: jest.fn()
        };
        const mockUser = { id: 'user-id', firstName: 'John', lastName: 'Doe' };

        beforeEach(() => {
            mockDbManager.models.Comment.findOne.mockResolvedValue(mockComment);
            mockDbManager.models.User.findByPk.mockResolvedValue(mockUser);
            mockComment.update.mockResolvedValue({ ...mockComment, content: 'Updated content' });
        });

        it('should update comment successfully', async () => {
            // Arrange
            const commentId = 'comment-id';
            const userId = 'user-id';
            const content = 'Updated content';

            // Act
            const result = await commentService.updateComment(commentId, userId, content);

            // Assert
            expect(mockDbManager.models.Comment.findOne).toHaveBeenCalledWith({
                where: { id: commentId, isDeleted: false }
            });
            expect(mockComment.update).toHaveBeenCalledWith({ content });
            expect(mockFormatters.formatCommentResponse).toHaveBeenCalled();
        });

        it('should throw error for comment not found', async () => {
            // Arrange
            mockDbManager.models.Comment.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(commentService.updateComment('nonexistent-id', 'user-id', 'content')).rejects.toThrow('Comment not found or unauthorized');
        });

        it('should throw error for unauthorized user', async () => {
            // Arrange
            mockComment.userId = 'different-user-id';

            // Act & Assert
            await expect(commentService.updateComment('comment-id', 'user-id', 'content')).rejects.toThrow('Comment not found or unauthorized');
        });
    });

    describe('deleteComment', () => {
        const mockComment = {
            id: 'comment-id',
            userId: 'user-id',
            update: jest.fn()
        };

        beforeEach(() => {
            mockDbManager.models.Comment.findOne.mockResolvedValue(mockComment);
            mockComment.update.mockResolvedValue({ ...mockComment, isDeleted: true });
        });

        it('should delete comment successfully', async () => {
            // Arrange
            const commentId = 'comment-id';
            const userId = 'user-id';

            // Act
            const result = await commentService.deleteComment(commentId, userId);

            // Assert
            expect(mockDbManager.models.Comment.findOne).toHaveBeenCalledWith({
                where: { id: commentId, isDeleted: false }
            });
            expect(mockComment.update).toHaveBeenCalledWith({ isDeleted: true });
        });

        it('should throw error for comment not found', async () => {
            // Arrange
            mockDbManager.models.Comment.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(commentService.deleteComment('nonexistent-id', 'user-id')).rejects.toThrow('Comment not found or unauthorized');
        });

        it('should throw error for unauthorized user', async () => {
            // Arrange
            mockComment.userId = 'different-user-id';

            // Act & Assert
            await expect(commentService.deleteComment('comment-id', 'user-id')).rejects.toThrow('Comment not found or unauthorized');
        });
    });

    describe('getUserComments', () => {
        const mockComments = [
            {
                id: 'comment-1',
                userId: 'user-id',
                content: 'User comment 1',
                author: { id: 'user-id', firstName: 'John' },
                post: { id: 'post-1', content: 'Post content' }
            }
        ];

        beforeEach(() => {
            mockDbManager.models.Comment.findAndCountAll.mockResolvedValue({
                count: 1,
                rows: mockComments
            });
        });

        it('should get user comments with pagination', async () => {
            // Arrange
            const userId = 'user-id';
            const page = 1;
            const limit = 10;

            // Act
            const result = await commentService.getUserComments(userId, page, limit);

            // Assert
            expect(mockDbManager.models.Comment.findAndCountAll).toHaveBeenCalledWith({
                where: { userId: 'user-id', isDeleted: false },
                include: [
                    { model: mockDbManager.models.User, as: 'author', attributes: ['id', 'firstName', 'lastName', 'avatarUrl'] }
                ],
                order: [['created_at', 'DESC']],
                limit: 10,
                offset: 0,
                distinct: true
            });
            expect(result).toHaveProperty('count', 1);
            expect(result).toHaveProperty('rows');
        });

        it('should handle pagination correctly', async () => {
            // Arrange
            const userId = 'user-id';
            const page = 2;
            const limit = 5;

            // Act
            await commentService.getUserComments(userId, page, limit);

            // Assert
            expect(mockDbManager.models.Comment.findAndCountAll).toHaveBeenCalledWith(
                expect.objectContaining({
                    limit: 5,
                    offset: 5
                })
            );
        });
    });

    describe('_getRepliesForComments', () => {
        it('should return empty array when no comment IDs provided', async () => {
            // Act
            const result = await commentService._getRepliesForComments([]);

            // Assert
            expect(result).toEqual([]);
        });

        it('should handle SQL query for replies', async () => {
            // Arrange
            const commentIds = ['comment-1', 'comment-2'];
            mockSequelize.query.mockClear();
            mockSequelize.query.mockResolvedValueOnce([]); // replies query
            mockSequelize.query.mockResolvedValueOnce([]); // reactions query

            // Act
            const result = await commentService._getRepliesForComments(commentIds);

            // Assert
            expect(mockSequelize.query).toHaveBeenCalled();
            expect(result).toEqual([]);
        });
    });
});