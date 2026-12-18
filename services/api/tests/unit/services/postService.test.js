import { jest } from '@jest/globals';

// Mock de todas las dependencias
const mockDbManager = {
    models: {
        Post: {
            create: jest.fn(),
            findOne: jest.fn(),
            findByPk: jest.fn(),
            findAndCountAll: jest.fn()
        },
        Comment: {},
        Reaction: {
            findAndCountAll: jest.fn()
        },
        Reply: {},
        ReplyReaction: {},
        User: {
            findByPk: jest.fn()
        },
        Share: {
            findOne: jest.fn()
        },
        CommunityRequest: {
            findAll: jest.fn()
        },
        Community: {
            findByPk: jest.fn()
        }
    }
};

const mockUploadToS3 = jest.fn();

const mockShareService = {
    getSharesForFeed: jest.fn(),
    getUserShares: jest.fn()
};

// Mock de formatters
const mockFormatters = {
    formatPostResponse: jest.fn((post, user) => ({ 
        id: post.id, 
        content: post.content, 
        author: { id: user.id, firstName: user.firstName } 
    })),
    formatCommentResponse: jest.fn(),
    formatReplyResponse: jest.fn(),
    formatFeedItemResponse: jest.fn((post) => ({ 
        ...post, 
        type: 'post',
        created_at: post.created_at || new Date().toISOString()
    }))
};

// Mock de módulos
jest.unstable_mockModule('../../../src/database/manager.js', () => ({
    default: mockDbManager
}));

jest.unstable_mockModule('../../../src/app/middlewares/uploadToS3.js', () => ({
    default: mockUploadToS3
}));

jest.unstable_mockModule('../../../src/app/services/shareService.js', () => ({
    default: mockShareService
}));

jest.unstable_mockModule('../../../src/app/utils/responseFormatter.js', () => mockFormatters);

// Importar el service después de los mocks
const { default: postService } = await import('../../../src/app/services/postService.js');

describe('PostService Unit Tests', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        process.env.NODE_ENV = 'test';
    });

    describe('createPost', () => {
        const mockUser = { id: 'user-id', firstName: 'John', lastName: 'Doe', avatarUrl: null };
        const mockPost = { id: 'post-id', userId: 'user-id', content: 'Test content', mediaUrl: null };

        beforeEach(() => {
            mockDbManager.models.Post.create.mockResolvedValue(mockPost);
            mockDbManager.models.User.findByPk.mockResolvedValue(mockUser);
        });

        it('should create post with content only', async () => {
            // Arrange
            const userId = 'user-id';
            const postData = { content: 'Test content', visibility: 'public' };

            // Act
            const result = await postService.createPost(userId, postData);

            // Assert
            expect(mockDbManager.models.Post.create).toHaveBeenCalledWith({
                userId: 'user-id',
                content: 'Test content',
                mediaUrl: null,
                visibility: 'public',
                communityId: null
            });
            expect(mockDbManager.models.User.findByPk).toHaveBeenCalledWith('user-id', {
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl']
            });
            expect(mockFormatters.formatPostResponse).toHaveBeenCalledWith(mockPost, mockUser);
        });

        it('should create post with media file', async () => {
            // Arrange
            const userId = 'user-id';
            const postData = { content: 'Test content', mediaFile: 'base64-image-data' };
            mockUploadToS3.mockResolvedValue('https://s3.amazonaws.com/test-image.jpg');

            // Act
            await postService.createPost(userId, postData);

            // Assert
            expect(mockDbManager.models.Post.create).toHaveBeenCalledWith({
                userId: 'user-id',
                content: 'Test content',
                mediaUrl: 'https://test-bucket.s3.amazonaws.com/test-file.jpg',
                visibility: 'public',
                communityId: null
            });
        });

        it('should create post with media only', async () => {
            // Arrange
            const userId = 'user-id';
            const postData = { mediaFile: 'base64-image-data' };

            // Act
            await postService.createPost(userId, postData);

            // Assert
            expect(mockDbManager.models.Post.create).toHaveBeenCalledWith({
                userId: 'user-id',
                content: undefined,
                mediaUrl: 'https://test-bucket.s3.amazonaws.com/test-file.jpg',
                visibility: 'public',
                communityId: null
            });
        });

        it('should throw error when no content and no media', async () => {
            // Arrange
            const userId = 'user-id';
            const postData = {};

            // Act & Assert
            await expect(postService.createPost(userId, postData)).rejects.toThrow('Either content or media file is required');
        });

        it('should create post with community ID', async () => {
            // Arrange
            const userId = 'user-id';
            const postData = { content: 'Test content', communityId: 'community-id' };

            // Act
            await postService.createPost(userId, postData);

            // Assert
            expect(mockDbManager.models.Post.create).toHaveBeenCalledWith({
                userId: 'user-id',
                content: 'Test content',
                mediaUrl: null,
                visibility: 'public',
                communityId: 'community-id'
            });
        });
    });

    describe('updatePost', () => {
        const mockPost = {
            id: 'post-id',
            userId: 'user-id',
            content: 'Original content',
            mediaUrl: null,
            update: jest.fn()
        };
        const mockUser = { id: 'user-id', firstName: 'John', lastName: 'Doe' };

        beforeEach(() => {
            mockDbManager.models.Post.findOne.mockResolvedValue(mockPost);
            mockDbManager.models.User.findByPk.mockResolvedValue(mockUser);
            mockPost.update.mockResolvedValue({ ...mockPost, content: 'Updated content' });
        });

        it('should update post content successfully', async () => {
            // Arrange
            const postId = 'post-id';
            const userId = 'user-id';
            const updateData = { content: 'Updated content' };

            // Act
            const result = await postService.updatePost(postId, userId, updateData);

            // Assert
            expect(mockDbManager.models.Post.findOne).toHaveBeenCalledWith({
                where: { id: 'post-id', isDeleted: false }
            });
            expect(mockPost.update).toHaveBeenCalledWith({
                content: 'Updated content',
                visibility: undefined
            });
            expect(mockFormatters.formatPostResponse).toHaveBeenCalled();
        });

        it('should update post with new media', async () => {
            // Arrange
            const postId = 'post-id';
            const userId = 'user-id';
            const updateData = { content: 'Updated content', mediaFile: 'new-image-data' };

            // Act
            await postService.updatePost(postId, userId, updateData);

            // Assert
            expect(mockPost.update).toHaveBeenCalledWith({
                content: 'Updated content',
                visibility: undefined,
                mediaUrl: 'https://test-bucket.s3.amazonaws.com/test-file.jpg'
            });
        });

        it('should remove media when removeMedia is true', async () => {
            // Arrange
            const postId = 'post-id';
            const userId = 'user-id';
            const updateData = { content: 'Updated content', removeMedia: true };

            // Act
            await postService.updatePost(postId, userId, updateData);

            // Assert
            expect(mockPost.update).toHaveBeenCalledWith({
                content: 'Updated content',
                visibility: undefined,
                mediaUrl: null
            });
        });

        it('should throw error for post not found', async () => {
            // Arrange
            const postId = 'nonexistent-id';
            const userId = 'user-id';
            const updateData = { content: 'Updated content' };
            mockDbManager.models.Post.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(postService.updatePost(postId, userId, updateData)).rejects.toThrow('Post not found or unauthorized');
        });

        it('should throw error for unauthorized user', async () => {
            // Arrange
            const postId = 'post-id';
            const userId = 'different-user-id';
            const updateData = { content: 'Updated content' };

            // Act & Assert
            await expect(postService.updatePost(postId, userId, updateData)).rejects.toThrow('Post not found or unauthorized');
        });

        it('should throw error when removing both content and media', async () => {
            // Arrange
            const postId = 'post-id';
            const userId = 'user-id';
            const updateData = { content: '', removeMedia: true };

            // Act & Assert
            await expect(postService.updatePost(postId, userId, updateData)).rejects.toThrow('Either content or media file is required');
        });
    });

    describe('deletePost', () => {
        const mockPost = {
            id: 'post-id',
            userId: 'user-id',
            update: jest.fn()
        };

        beforeEach(() => {
            mockDbManager.models.Post.findOne.mockResolvedValue(mockPost);
            mockPost.update.mockResolvedValue({ ...mockPost, isDeleted: true });
        });

        it('should delete post successfully', async () => {
            // Arrange
            const postId = 'post-id';
            const userId = 'user-id';

            // Act
            const result = await postService.deletePost(postId, userId);

            // Assert
            expect(mockDbManager.models.Post.findOne).toHaveBeenCalledWith({
                where: { id: 'post-id', isDeleted: false }
            });
            expect(mockPost.update).toHaveBeenCalledWith({ isDeleted: true });
        });

        it('should throw error for post not found', async () => {
            // Arrange
            const postId = 'nonexistent-id';
            const userId = 'user-id';
            mockDbManager.models.Post.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(postService.deletePost(postId, userId)).rejects.toThrow('Post not found or unauthorized');
        });

        it('should throw error for unauthorized user', async () => {
            // Arrange
            const postId = 'post-id';
            const userId = 'different-user-id';

            // Act & Assert
            await expect(postService.deletePost(postId, userId)).rejects.toThrow('Post not found or unauthorized');
        });
    });

    describe('getUserPosts', () => {
        const mockPosts = [
            { id: 'post-1', content: 'Post 1', created_at: '2024-01-01' },
            { id: 'post-2', content: 'Post 2', created_at: '2024-01-02' }
        ];

        beforeEach(() => {
            mockDbManager.models.Post.findAndCountAll.mockResolvedValue({
                count: 2,
                rows: mockPosts
            });
        });

        it('should get user posts with pagination', async () => {
            // Arrange
            const userId = 'user-id';
            const page = 1;
            const limit = 10;

            // Act
            const result = await postService.getUserPosts(userId, page, limit);

            // Assert
            expect(mockDbManager.models.Post.findAndCountAll).toHaveBeenCalledWith({
                where: { userId: 'user-id', isDeleted: false, approvalStatus: 'approved' },
                include: [
                    { model: mockDbManager.models.User, as: 'author', attributes: ['id', 'firstName', 'lastName', 'avatarUrl'] },
                    { model: mockDbManager.models.Reaction, as: 'reactions', where: { isDeleted: false }, required: false, attributes: ['type', 'userId'] }
                ],
                order: [['created_at', 'DESC']],
                limit: 10,
                offset: 0
            });
            expect(result).toHaveProperty('data');
            expect(result).toHaveProperty('pagination');
            expect(result.pagination.total).toBe(2);
        });

        it('should handle pagination correctly', async () => {
            // Arrange
            const userId = 'user-id';
            const page = 2;
            const limit = 5;

            // Act
            await postService.getUserPosts(userId, page, limit);

            // Assert
            expect(mockDbManager.models.Post.findAndCountAll).toHaveBeenCalledWith(
                expect.objectContaining({
                    limit: 5,
                    offset: 5
                })
            );
        });
    });

    describe('getFeed', () => {
        const mockPosts = [
            { id: 'post-1', content: 'Post 1', created_at: '2024-01-01' }
        ];
        const mockShares = {
            shares: [{ id: 'share-1', type: 'share', created_at: '2024-01-02' }],
            pagination: { total: 1 }
        };

        beforeEach(() => {
            mockDbManager.models.Post.findAndCountAll.mockResolvedValue({
                count: 1,
                rows: mockPosts
            });
            mockShareService.getSharesForFeed.mockResolvedValue(mockShares);
        });

        it('should get public feed with posts and shares', async () => {
            // Arrange
            const page = 1;
            const limit = 10;
            
            // Mock CommunityRequest.findAll para usuario sin comunidades
            mockDbManager.models.CommunityRequest.findAll.mockResolvedValue([]);

            // Act
            const result = await postService.getFeed(page, limit);

            // Assert
            expect(mockDbManager.models.Post.findAndCountAll).toHaveBeenCalledWith({
                where: { 
                    isDeleted: false,
                    approvalStatus: 'approved',
                    [Symbol.for('or')]: [
                        { visibility: 'public', communityId: null }
                    ]
                },
                include: [
                    { model: mockDbManager.models.User, as: 'author', attributes: ['id', 'firstName', 'lastName', 'avatarUrl'] },
                    { model: mockDbManager.models.Reaction, as: 'reactions', where: { isDeleted: false }, required: false, attributes: ['type', 'userId'] }
                ],
                order: [['created_at', 'DESC']],
                limit: Math.ceil(10 * 0.7),
                offset: 0
            });
            expect(mockShareService.getSharesForFeed).toHaveBeenCalledWith(1, Math.ceil(10 * 0.3), null);
            expect(result).toHaveProperty('data');
            expect(result).toHaveProperty('pagination');
        });
    });

    describe('getUserFeed', () => {
        const mockPosts = [
            { id: 'post-1', content: 'Post 1', created_at: '2024-01-01' }
        ];
        const mockShares = {
            shares: [{ id: 'share-1', type: 'share', created_at: '2024-01-02' }],
            pagination: { total: 1 }
        };

        beforeEach(() => {
            mockDbManager.models.Post.findAndCountAll.mockResolvedValue({
                count: 1,
                rows: mockPosts
            });
            mockShareService.getUserShares.mockResolvedValue(mockShares);
        });

        it('should get user specific feed', async () => {
            // Arrange
            const userId = 'user-id';
            const page = 1;
            const limit = 10;
            const currentUserId = 'current-user-id';

            // Act
            const result = await postService.getUserFeed(userId, page, limit, currentUserId);

            // Assert
            expect(mockDbManager.models.Post.findAndCountAll).toHaveBeenCalledWith({
                where: { userId: 'user-id', isDeleted: false, approvalStatus: 'approved' },
                include: [
                    { model: mockDbManager.models.User, as: 'author', attributes: ['id', 'firstName', 'lastName', 'avatarUrl'] },
                    { model: mockDbManager.models.Reaction, as: 'reactions', where: { isDeleted: false }, required: false, attributes: ['type', 'userId'] }
                ],
                order: [['created_at', 'DESC']],
                limit: Math.ceil(10 * 0.7),
                offset: 0
            });
            expect(mockShareService.getUserShares).toHaveBeenCalledWith('user-id', 1, Math.ceil(10 * 0.3), 'current-user-id');
        });
    });

    describe('getCommunityPosts', () => {
        const mockPosts = [
            { id: 'post-1', content: 'Community Post 1', created_at: '2024-01-01' }
        ];

        beforeEach(() => {
            mockDbManager.models.Post.findAndCountAll.mockResolvedValue({
                count: 1,
                rows: mockPosts
            });
        });

        it('should get community posts', async () => {
            // Arrange
            const communityId = 'community-id';
            const page = 1;
            const limit = 10;

            // Act
            const result = await postService.getCommunityPosts(communityId, page, limit);

            // Assert
            expect(mockDbManager.models.Post.findAndCountAll).toHaveBeenCalledWith({
                where: { communityId: 'community-id', isDeleted: false, approvalStatus: 'approved' },
                include: [
                    { model: mockDbManager.models.User, as: 'author', attributes: ['id', 'firstName', 'lastName', 'avatarUrl'] },
                    { model: mockDbManager.models.Reaction, as: 'reactions', where: { isDeleted: false }, required: false, attributes: ['type', 'userId'] }
                ],
                order: [['created_at', 'DESC']],
                limit: 10,
                offset: 0
            });
            expect(result).toHaveProperty('data');
            expect(result).toHaveProperty('pagination');
        });
    });

    describe('getUserReactions', () => {
        const mockReactions = [
            { id: 'reaction-1', type: 'like', userId: 'user-id' }
        ];

        beforeEach(() => {
            mockDbManager.models.Reaction.findAndCountAll.mockResolvedValue({
                count: 1,
                rows: mockReactions
            });
        });

        it('should get user reactions with pagination', async () => {
            // Arrange
            const userId = 'user-id';
            const page = 1;
            const limit = 10;

            // Act
            const result = await postService.getUserReactions(userId, page, limit);

            // Assert
            expect(mockDbManager.models.Reaction.findAndCountAll).toHaveBeenCalledWith({
                where: { userId: 'user-id', isDeleted: false },
                include: [
                    { model: mockDbManager.models.User, as: 'user', attributes: ['id', 'firstName', 'lastName', 'avatarUrl'] },
                    {
                        model: mockDbManager.models.Post, as: 'post', 
                        attributes: ['id', 'content'], 
                        where: { isDeleted: false }, 
                        required: true,
                        include: [{ model: mockDbManager.models.User, as: 'author', attributes: ['id', 'firstName', 'lastName'] }]
                    }
                ],
                order: [['created_at', 'DESC']],
                limit: 10,
                offset: 0
            });
        });
    });
});