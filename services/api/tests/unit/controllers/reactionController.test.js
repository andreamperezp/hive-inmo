import { jest } from '@jest/globals';
import { createMockRequest, createMockResponse, expectStatus, expectJsonResponse } from '../../testHelpers.js';

// Mock de servicios y dependencias
const mockReactionService = {
  getPostReactions: jest.fn(),
  togglePostReaction: jest.fn(),
  removePostReaction: jest.fn(),
  getCommentReactions: jest.fn(),
  toggleCommentReaction: jest.fn(),
  removeCommentReaction: jest.fn(),
  getShareReactions: jest.fn(),
  toggleShareReaction: jest.fn(),
  removeShareReaction: jest.fn()
};

const mockValidator = {
  isValidUUID: jest.fn()
};

// Mock de los módulos
jest.unstable_mockModule('../../../src/app/services/reactionService.js', () => ({
  default: mockReactionService
}));

jest.unstable_mockModule('../../../src/app/validators/baseValidator.js', () => ({
  isValidUUID: mockValidator.isValidUUID
}));

// Importar el controlador DESPUÉS de los mocks
const { default: reactionController } = await import('../../../src/app/controllers/reactionController.js');

describe('ReactionController Unit Tests', () => {
  let req, res;

  beforeEach(() => {
    req = createMockRequest();
    res = createMockResponse();
    
    // Limpiar mocks
    jest.clearAllMocks();
  });

  describe('Post Reactions', () => {
    describe('getPostReactions', () => {
      it('should get post reactions successfully', async () => {
        // Arrange
        const postId = 'valid-uuid';
        const mockReactions = [{ type: 'like', count: 5 }];
        
        req.params = { id: postId };
        mockValidator.isValidUUID.mockReturnValue(true);
        mockReactionService.getPostReactions.mockResolvedValue(mockReactions);

        // Act
        await reactionController.getPostReactions(req, res);

        // Assert
        expect(mockValidator.isValidUUID).toHaveBeenCalledWith(postId);
        expect(mockReactionService.getPostReactions).toHaveBeenCalledWith(postId);
        expectJsonResponse(res, mockReactions);
      });

      it('should return 404 for invalid UUID', async () => {
        // Arrange
        req.params = { id: 'invalid-uuid' };
        mockValidator.isValidUUID.mockReturnValue(false);

        // Act
        await reactionController.getPostReactions(req, res);

        // Assert
        expectStatus(res, 404);
        expect(res.json).toHaveBeenCalledWith({
          error: 'Not Found',
          message: 'Post not found'
        });
      });
    });

    describe('togglePostReaction', () => {
      it('should toggle post reaction successfully', async () => {
        // Arrange
        const postId = 'valid-uuid';
        const type = 'like';
        const mockReaction = { id: 'reaction-id', type, userId: 'user-id' };
        
        req.params = { id: postId };
        req.body = { type };
        req.user = { userId: 'user-id' };
        mockValidator.isValidUUID.mockReturnValue(true);
        mockReactionService.togglePostReaction.mockResolvedValue(mockReaction);

        // Act
        await reactionController.togglePostReaction(req, res);

        // Assert
        expect(mockValidator.isValidUUID).toHaveBeenCalledWith(postId);
        expect(mockReactionService.togglePostReaction).toHaveBeenCalledWith(postId, 'user-id', type);
        expectJsonResponse(res, mockReaction);
      });

      it('should use default reaction type', async () => {
        // Arrange
        const postId = 'valid-uuid';
        const mockReaction = { id: 'reaction-id', type: 'like', userId: 'user-id' };
        
        req.params = { id: postId };
        req.body = {};
        req.user = { userId: 'user-id' };
        mockValidator.isValidUUID.mockReturnValue(true);
        mockReactionService.togglePostReaction.mockResolvedValue(mockReaction);

        // Act
        await reactionController.togglePostReaction(req, res);

        // Assert
        expect(mockReactionService.togglePostReaction).toHaveBeenCalledWith(postId, 'user-id', 'like');
      });

      it('should return 404 for non-existent post', async () => {
        // Arrange
        req.params = { id: 'valid-uuid' };
        req.body = { type: 'like' };
        req.user = { userId: 'user-id' };
        mockValidator.isValidUUID.mockReturnValue(true);
        mockReactionService.togglePostReaction.mockRejectedValue(new Error('Post not found'));

        // Act
        await reactionController.togglePostReaction(req, res);

        // Assert
        expectStatus(res, 404);
        expect(res.json).toHaveBeenCalledWith({
          error: 'Not Found',
          message: 'Post not found'
        });
      });
    });

    describe('removePostReaction', () => {
      it('should remove post reaction successfully', async () => {
        // Arrange
        const postId = 'valid-uuid';
        
        req.params = { id: postId };
        req.user = { userId: 'user-id' };
        mockValidator.isValidUUID.mockReturnValue(true);
        mockReactionService.removePostReaction.mockResolvedValue();

        // Act
        await reactionController.removePostReaction(req, res);

        // Assert
        expect(mockValidator.isValidUUID).toHaveBeenCalledWith(postId);
        expect(mockReactionService.removePostReaction).toHaveBeenCalledWith(postId, 'user-id');
        expectStatus(res, 204);
        expect(res.send).toHaveBeenCalled();
      });
    });
  });

  describe('Comment Reactions', () => {
    describe('getCommentReactions', () => {
      it('should get comment reactions successfully', async () => {
        // Arrange
        const commentId = 'valid-uuid';
        const mockReactions = [{ type: 'love', count: 3 }];
        
        req.params = { id: commentId };
        mockValidator.isValidUUID.mockReturnValue(true);
        mockReactionService.getCommentReactions.mockResolvedValue(mockReactions);

        // Act
        await reactionController.getCommentReactions(req, res);

        // Assert
        expect(mockValidator.isValidUUID).toHaveBeenCalledWith(commentId);
        expect(mockReactionService.getCommentReactions).toHaveBeenCalledWith(commentId);
        expectJsonResponse(res, mockReactions);
      });

      it('should return 404 for invalid UUID', async () => {
        // Arrange
        req.params = { id: 'invalid-uuid' };
        mockValidator.isValidUUID.mockReturnValue(false);

        // Act
        await reactionController.getCommentReactions(req, res);

        // Assert
        expectStatus(res, 404);
        expect(res.json).toHaveBeenCalledWith({
          error: 'Not Found',
          message: 'Comment not found'
        });
      });
    });

    describe('toggleCommentReaction', () => {
      it('should toggle comment reaction successfully', async () => {
        // Arrange
        const commentId = 'valid-uuid';
        const type = 'love';
        const mockReaction = { id: 'reaction-id', type, userId: 'user-id' };
        
        req.params = { id: commentId };
        req.body = { type };
        req.user = { userId: 'user-id' };
        mockValidator.isValidUUID.mockReturnValue(true);
        mockReactionService.toggleCommentReaction.mockResolvedValue(mockReaction);

        // Act
        await reactionController.toggleCommentReaction(req, res);

        // Assert
        expect(mockValidator.isValidUUID).toHaveBeenCalledWith(commentId);
        expect(mockReactionService.toggleCommentReaction).toHaveBeenCalledWith(commentId, 'user-id', type);
        expectJsonResponse(res, mockReaction);
      });
    });

    describe('removeCommentReaction', () => {
      it('should remove comment reaction successfully', async () => {
        // Arrange
        const commentId = 'valid-uuid';
        
        req.params = { id: commentId };
        req.user = { userId: 'user-id' };
        mockValidator.isValidUUID.mockReturnValue(true);
        mockReactionService.removeCommentReaction.mockResolvedValue();

        // Act
        await reactionController.removeCommentReaction(req, res);

        // Assert
        expect(mockValidator.isValidUUID).toHaveBeenCalledWith(commentId);
        expect(mockReactionService.removeCommentReaction).toHaveBeenCalledWith(commentId, 'user-id');
        expectStatus(res, 204);
        expect(res.send).toHaveBeenCalled();
      });
    });
  });

  describe('Share Reactions', () => {
    describe('getShareReactions', () => {
      it('should get share reactions successfully', async () => {
        // Arrange
        const shareId = 'valid-uuid';
        const mockReactions = [{ type: 'laugh', count: 2 }];
        
        req.params = { id: shareId };
        mockValidator.isValidUUID.mockReturnValue(true);
        mockReactionService.getShareReactions.mockResolvedValue(mockReactions);

        // Act
        await reactionController.getShareReactions(req, res);

        // Assert
        expect(mockValidator.isValidUUID).toHaveBeenCalledWith(shareId);
        expect(mockReactionService.getShareReactions).toHaveBeenCalledWith(shareId);
        expectJsonResponse(res, mockReactions);
      });

      it('should return 404 for invalid UUID', async () => {
        // Arrange
        req.params = { id: 'invalid-uuid' };
        mockValidator.isValidUUID.mockReturnValue(false);

        // Act
        await reactionController.getShareReactions(req, res);

        // Assert
        expectStatus(res, 404);
        expect(res.json).toHaveBeenCalledWith({
          error: 'Not Found',
          message: 'Share not found'
        });
      });
    });

    describe('toggleShareReaction', () => {
      it('should toggle share reaction successfully', async () => {
        // Arrange
        const shareId = 'valid-uuid';
        const type = 'angry';
        const mockReaction = { id: 'reaction-id', type, userId: 'user-id' };
        
        req.params = { id: shareId };
        req.body = { type };
        req.user = { userId: 'user-id' };
        mockValidator.isValidUUID.mockReturnValue(true);
        mockReactionService.toggleShareReaction.mockResolvedValue(mockReaction);

        // Act
        await reactionController.toggleShareReaction(req, res);

        // Assert
        expect(mockValidator.isValidUUID).toHaveBeenCalledWith(shareId);
        expect(mockReactionService.toggleShareReaction).toHaveBeenCalledWith(shareId, 'user-id', type);
        expectJsonResponse(res, mockReaction);
      });
    });

    describe('removeShareReaction', () => {
      it('should remove share reaction successfully', async () => {
        // Arrange
        const shareId = 'valid-uuid';
        
        req.params = { id: shareId };
        req.user = { userId: 'user-id' };
        mockValidator.isValidUUID.mockReturnValue(true);
        mockReactionService.removeShareReaction.mockResolvedValue();

        // Act
        await reactionController.removeShareReaction(req, res);

        // Assert
        expect(mockValidator.isValidUUID).toHaveBeenCalledWith(shareId);
        expect(mockReactionService.removeShareReaction).toHaveBeenCalledWith(shareId, 'user-id');
        expectStatus(res, 204);
        expect(res.send).toHaveBeenCalled();
      });
    });
  });
});