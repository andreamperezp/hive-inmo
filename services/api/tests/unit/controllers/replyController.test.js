import { jest } from '@jest/globals';

// Mock de todas las dependencias
const mockReplyService = {
    getCommentReplies: jest.fn(),
    createReply: jest.fn(),
    updateReply: jest.fn(),
    deleteReply: jest.fn(),
    getReplyReactions: jest.fn(),
    toggleReplyReaction: jest.fn(),
    removeReplyReaction: jest.fn()
};

const mockValidators = {
    isValidUUID: jest.fn()
};

// Mock de módulos
jest.unstable_mockModule('../../../src/app/services/replyService.js', () => ({
    default: mockReplyService
}));

jest.unstable_mockModule('../../../src/app/validators/baseValidator.js', () => mockValidators);

// Importar el controller después de los mocks
const { default: replyController } = await import('../../../src/app/controllers/replyController.js');

describe('ReplyController Unit Tests', () => {
    let mockReq, mockRes;

    beforeEach(() => {
        jest.clearAllMocks();
        
        mockReq = {
            params: {},
            query: {},
            body: {},
            user: { userId: 'user-id' }
        };
        
        mockRes = {
            json: jest.fn().mockReturnThis(),
            status: jest.fn().mockReturnThis(),
            send: jest.fn().mockReturnThis()
        };
    });

    describe('getCommentReplies', () => {
        it('should get comment replies successfully', async () => {
            // Arrange
            mockReq.params.id = 'comment-id';
            mockReq.query = { page: '1', limit: '10' };
            mockValidators.isValidUUID.mockReturnValue(true);
            
            const mockReplies = {
                rows: [{ id: 'reply-1', content: 'Test reply' }],
                count: 1
            };
            mockReplyService.getCommentReplies.mockResolvedValue(mockReplies);

            // Act
            await replyController.getCommentReplies(mockReq, mockRes);

            // Assert
            expect(mockValidators.isValidUUID).toHaveBeenCalledWith('comment-id');
            expect(mockReplyService.getCommentReplies).toHaveBeenCalledWith('comment-id', 1, 10, 'user-id');
            expect(mockRes.json).toHaveBeenCalledWith(mockReplies);
        });

        it('should return 404 for invalid UUID', async () => {
            // Arrange
            mockReq.params.id = 'invalid-uuid';
            mockValidators.isValidUUID.mockReturnValue(false);

            // Act
            await replyController.getCommentReplies(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(404);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Not Found',
                message: 'Comment not found'
            });
        });

        it('should handle service errors', async () => {
            // Arrange
            mockReq.params.id = 'comment-id';
            mockValidators.isValidUUID.mockReturnValue(true);
            mockReplyService.getCommentReplies.mockRejectedValue(new Error('Database error'));

            // Act
            await replyController.getCommentReplies(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(500);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Internal Server Error',
                message: 'Failed to get replies'
            });
        });

        it('should handle anonymous user', async () => {
            // Arrange
            mockReq.params.id = 'comment-id';
            mockReq.user = null;
            mockValidators.isValidUUID.mockReturnValue(true);
            mockReplyService.getCommentReplies.mockResolvedValue({ rows: [], count: 0 });

            // Act
            await replyController.getCommentReplies(mockReq, mockRes);

            // Assert
            expect(mockReplyService.getCommentReplies).toHaveBeenCalledWith('comment-id', 1, 10, null);
        });
    });

    describe('createReply', () => {
        it('should create reply successfully', async () => {
            // Arrange
            mockReq.params.id = 'comment-id';
            mockReq.body.content = 'New reply content';
            mockValidators.isValidUUID.mockReturnValue(true);
            
            const mockReply = { id: 'reply-id', content: 'New reply content' };
            mockReplyService.createReply.mockResolvedValue(mockReply);

            // Act
            await replyController.createReply(mockReq, mockRes);

            // Assert
            expect(mockValidators.isValidUUID).toHaveBeenCalledWith('comment-id');
            expect(mockReplyService.createReply).toHaveBeenCalledWith('comment-id', 'user-id', 'New reply content');
            expect(mockRes.status).toHaveBeenCalledWith(201);
            expect(mockRes.json).toHaveBeenCalledWith(mockReply);
        });

        it('should return 404 for invalid UUID', async () => {
            // Arrange
            mockReq.params.id = 'invalid-uuid';
            mockValidators.isValidUUID.mockReturnValue(false);

            // Act
            await replyController.createReply(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(404);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Not Found',
                message: 'Comment not found'
            });
        });

        it('should handle service errors', async () => {
            // Arrange
            mockReq.params.id = 'comment-id';
            mockReq.body.content = 'Reply content';
            mockValidators.isValidUUID.mockReturnValue(true);
            mockReplyService.createReply.mockRejectedValue(new Error('Database connection failed'));

            // Act
            await replyController.createReply(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(500);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Internal Server Error',
                message: 'Failed to create reply'
            });
        });
    });

    describe('updateReply', () => {
        it('should update reply successfully', async () => {
            // Arrange
            mockReq.params.id = 'reply-id';
            mockReq.body.content = 'Updated reply content';
            mockValidators.isValidUUID.mockReturnValue(true);
            
            const mockReply = { id: 'reply-id', content: 'Updated reply content' };
            mockReplyService.updateReply.mockResolvedValue(mockReply);

            // Act
            await replyController.updateReply(mockReq, mockRes);

            // Assert
            expect(mockValidators.isValidUUID).toHaveBeenCalledWith('reply-id');
            expect(mockReplyService.updateReply).toHaveBeenCalledWith('reply-id', 'user-id', 'Updated reply content');
            expect(mockRes.json).toHaveBeenCalledWith(mockReply);
        });

        it('should return 404 for invalid UUID', async () => {
            // Arrange
            mockReq.params.id = 'invalid-uuid';
            mockValidators.isValidUUID.mockReturnValue(false);

            // Act
            await replyController.updateReply(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(404);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Not Found',
                message: 'Reply not found'
            });
        });

        it('should handle not found or unauthorized errors', async () => {
            // Arrange
            mockReq.params.id = 'reply-id';
            mockReq.body.content = 'Updated content';
            mockValidators.isValidUUID.mockReturnValue(true);
            mockReplyService.updateReply.mockRejectedValue(new Error('Reply not found or unauthorized'));

            // Act
            await replyController.updateReply(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(404);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Not Found',
                message: 'Reply not found or unauthorized'
            });
        });

        it('should handle other service errors', async () => {
            // Arrange
            mockReq.params.id = 'reply-id';
            mockReq.body.content = 'Updated content';
            mockValidators.isValidUUID.mockReturnValue(true);
            mockReplyService.updateReply.mockRejectedValue(new Error('Database error'));

            // Act
            await replyController.updateReply(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(500);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Internal Server Error',
                message: 'Failed to update reply'
            });
        });
    });

    describe('deleteReply', () => {
        it('should delete reply successfully', async () => {
            // Arrange
            mockReq.params.id = 'reply-id';
            mockValidators.isValidUUID.mockReturnValue(true);
            mockReplyService.deleteReply.mockResolvedValue();

            // Act
            await replyController.deleteReply(mockReq, mockRes);

            // Assert
            expect(mockValidators.isValidUUID).toHaveBeenCalledWith('reply-id');
            expect(mockReplyService.deleteReply).toHaveBeenCalledWith('reply-id', 'user-id');
            expect(mockRes.status).toHaveBeenCalledWith(204);
            expect(mockRes.send).toHaveBeenCalled();
        });

        it('should return 404 for invalid UUID', async () => {
            // Arrange
            mockReq.params.id = 'invalid-uuid';
            mockValidators.isValidUUID.mockReturnValue(false);

            // Act
            await replyController.deleteReply(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(404);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Not Found',
                message: 'Reply not found'
            });
        });

        it('should handle not found or unauthorized errors', async () => {
            // Arrange
            mockReq.params.id = 'reply-id';
            mockValidators.isValidUUID.mockReturnValue(true);
            mockReplyService.deleteReply.mockRejectedValue(new Error('Reply not found or unauthorized'));

            // Act
            await replyController.deleteReply(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(404);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Not Found',
                message: 'Reply not found or unauthorized'
            });
        });
    });

    describe('getReplyReactions', () => {
        it('should get reply reactions successfully', async () => {
            // Arrange
            mockReq.params.id = 'reply-id';
            mockValidators.isValidUUID.mockReturnValue(true);
            
            const mockReactions = [
                { id: 'reaction-1', type: 'like', user: { id: 'user-1', firstName: 'John' } }
            ];
            mockReplyService.getReplyReactions.mockResolvedValue(mockReactions);

            // Act
            await replyController.getReplyReactions(mockReq, mockRes);

            // Assert
            expect(mockValidators.isValidUUID).toHaveBeenCalledWith('reply-id');
            expect(mockReplyService.getReplyReactions).toHaveBeenCalledWith('reply-id');
            expect(mockRes.json).toHaveBeenCalledWith(mockReactions);
        });

        it('should return 404 for invalid UUID', async () => {
            // Arrange
            mockReq.params.id = 'invalid-uuid';
            mockValidators.isValidUUID.mockReturnValue(false);

            // Act
            await replyController.getReplyReactions(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(404);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Not Found',
                message: 'Reply not found'
            });
        });
    });

    describe('toggleReplyReaction', () => {
        it('should toggle reply reaction successfully', async () => {
            // Arrange
            mockReq.params.id = 'reply-id';
            mockReq.body.type = 'love';
            mockValidators.isValidUUID.mockReturnValue(true);
            
            const mockReaction = { id: 'reaction-id', type: 'love' };
            mockReplyService.toggleReplyReaction.mockResolvedValue(mockReaction);

            // Act
            await replyController.toggleReplyReaction(mockReq, mockRes);

            // Assert
            expect(mockValidators.isValidUUID).toHaveBeenCalledWith('reply-id');
            expect(mockReplyService.toggleReplyReaction).toHaveBeenCalledWith('reply-id', 'user-id', 'love');
            expect(mockRes.json).toHaveBeenCalledWith(mockReaction);
        });

        it('should use default reaction type when not provided', async () => {
            // Arrange
            mockReq.params.id = 'reply-id';
            mockReq.body = {}; // No type provided
            mockValidators.isValidUUID.mockReturnValue(true);
            mockReplyService.toggleReplyReaction.mockResolvedValue({});

            // Act
            await replyController.toggleReplyReaction(mockReq, mockRes);

            // Assert
            expect(mockReplyService.toggleReplyReaction).toHaveBeenCalledWith('reply-id', 'user-id', 'like');
        });

        it('should return 404 for reply not found', async () => {
            // Arrange
            mockReq.params.id = 'reply-id';
            mockReq.body.type = 'like';
            mockValidators.isValidUUID.mockReturnValue(true);
            mockReplyService.toggleReplyReaction.mockRejectedValue(new Error('Reply not found'));

            // Act
            await replyController.toggleReplyReaction(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(404);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Not Found',
                message: 'Reply not found'
            });
        });

        it('should handle other service errors', async () => {
            // Arrange
            mockReq.params.id = 'reply-id';
            mockReq.body.type = 'like';
            mockValidators.isValidUUID.mockReturnValue(true);
            mockReplyService.toggleReplyReaction.mockRejectedValue(new Error('Database error'));

            // Act
            await replyController.toggleReplyReaction(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(500);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Internal Server Error',
                message: 'Failed to toggle reply reaction'
            });
        });
    });

    describe('removeReplyReaction', () => {
        it('should remove reply reaction successfully', async () => {
            // Arrange
            mockReq.params.id = 'reply-id';
            mockValidators.isValidUUID.mockReturnValue(true);
            mockReplyService.removeReplyReaction.mockResolvedValue();

            // Act
            await replyController.removeReplyReaction(mockReq, mockRes);

            // Assert
            expect(mockValidators.isValidUUID).toHaveBeenCalledWith('reply-id');
            expect(mockReplyService.removeReplyReaction).toHaveBeenCalledWith('reply-id', 'user-id');
            expect(mockRes.status).toHaveBeenCalledWith(204);
            expect(mockRes.send).toHaveBeenCalled();
        });

        it('should return 404 for invalid UUID', async () => {
            // Arrange
            mockReq.params.id = 'invalid-uuid';
            mockValidators.isValidUUID.mockReturnValue(false);

            // Act
            await replyController.removeReplyReaction(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(404);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Not Found',
                message: 'Reply not found'
            });
        });

        it('should handle not found errors', async () => {
            // Arrange
            mockReq.params.id = 'reply-id';
            mockValidators.isValidUUID.mockReturnValue(true);
            mockReplyService.removeReplyReaction.mockRejectedValue(new Error('Reply reaction not found'));

            // Act
            await replyController.removeReplyReaction(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(404);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Not Found',
                message: 'Reply reaction not found'
            });
        });

        it('should handle other service errors', async () => {
            // Arrange
            mockReq.params.id = 'reply-id';
            mockValidators.isValidUUID.mockReturnValue(true);
            mockReplyService.removeReplyReaction.mockRejectedValue(new Error('Database error'));

            // Act
            await replyController.removeReplyReaction(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(500);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Internal Server Error',
                message: 'Failed to remove reply reaction'
            });
        });
    });
});