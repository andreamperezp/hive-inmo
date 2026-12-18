import { jest } from '@jest/globals';
import { createMockRequest, createMockResponse, expectStatus, expectJsonResponse } from '../../testHelpers.js';

// Mock de servicios y dependencias
const mockCommentService = {
  getPostComments: jest.fn(),
  getShareComments: jest.fn(),
  createComment: jest.fn(),
  updateComment: jest.fn(),
  deleteComment: jest.fn(),
  getUserComments: jest.fn()
};

const mockValidator = {
  isValidUUID: jest.fn()
};

const mockDbManager = {
  models: {
    Post: {
      findOne: jest.fn()
    },
    Share: {
      findOne: jest.fn()
    }
  }
};

// Mock de los módulos
jest.unstable_mockModule('../../../src/app/services/commentService.js', () => ({
  default: mockCommentService
}));

jest.unstable_mockModule('../../../src/app/validators/baseValidator.js', () => ({
  isValidUUID: mockValidator.isValidUUID
}));

jest.unstable_mockModule('../../../src/database/manager.js', () => ({
  default: mockDbManager
}));

// Importar el controlador DESPUÉS de los mocks
const { default: commentController } = await import('../../../src/app/controllers/commentController.js');

describe('CommentController Unit Tests', () => {
  let req, res;

  beforeEach(() => {
    req = createMockRequest();
    res = createMockResponse();
    
    // Limpiar mocks
    jest.clearAllMocks();
  });

  describe('getPostComments', () => {
    it('should return 404 for invalid UUID', async () => {
      // Arrange
      req.params = { id: 'invalid-uuid' };
      mockValidator.isValidUUID.mockReturnValue(false);

      // Act
      await commentController.getPostComments(req, res);

      // Assert
      expectStatus(res, 404);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Not Found',
        message: 'Post not found'
      });
    });

    it('should validate UUID parameter', async () => {
      // Arrange
      req.params = { id: 'valid-uuid' };
      req.query = { page: '1', limit: '10' };
      req.user = { userId: 'user-id' };
      mockValidator.isValidUUID.mockReturnValue(true);

      // Act
      await commentController.getPostComments(req, res);

      // Assert
      expect(mockValidator.isValidUUID).toHaveBeenCalledWith('valid-uuid');
    });
  });

  describe('createComment', () => {
    it('should create comment successfully', async () => {
      // Arrange
      const postId = 'valid-uuid';
      const content = 'Test comment';
      const mockComment = { id: 'comment-id', content, userId: 'user-id' };
      
      req.params = { id: postId };
      req.body = { content };
      req.user = { userId: 'user-id' };
      mockValidator.isValidUUID.mockReturnValue(true);
      mockCommentService.createComment.mockResolvedValue(mockComment);

      // Act
      await commentController.createComment(req, res);

      // Assert
      expect(mockValidator.isValidUUID).toHaveBeenCalledWith(postId);
      expect(mockCommentService.createComment).toHaveBeenCalledWith(postId, 'user-id', content);
      expectStatus(res, 201);
      expectJsonResponse(res, mockComment);
    });

    it('should return 404 for invalid UUID', async () => {
      // Arrange
      req.params = { id: 'invalid-uuid' };
      req.body = { content: 'Test comment' };
      req.user = { userId: 'user-id' };
      mockValidator.isValidUUID.mockReturnValue(false);

      // Act
      await commentController.createComment(req, res);

      // Assert
      expectStatus(res, 404);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Not Found',
        message: 'Post or share not found'
      });
    });

    it('should call service when valid data provided', async () => {
      // Arrange
      req.params = { id: 'valid-uuid' };
      req.body = { content: 'Test comment' };
      req.user = { userId: 'user-id' };
      const mockComment = { id: 'comment-id', content: 'Test comment' };
      mockValidator.isValidUUID.mockReturnValue(true);
      mockCommentService.createComment.mockResolvedValue(mockComment);

      // Act
      await commentController.createComment(req, res);

      // Assert
      expect(mockCommentService.createComment).toHaveBeenCalledWith('valid-uuid', 'user-id', 'Test comment');
      expectStatus(res, 201);
      expectJsonResponse(res, mockComment);
    });
  });

  describe('updateComment', () => {
    it('should update comment successfully', async () => {
      // Arrange
      const commentId = 'valid-uuid';
      const content = 'Updated comment';
      const mockComment = { id: commentId, content, userId: 'user-id' };
      
      req.params = { id: commentId };
      req.body = { content };
      req.user = { userId: 'user-id' };
      mockValidator.isValidUUID.mockReturnValue(true);
      mockCommentService.updateComment.mockResolvedValue(mockComment);

      // Act
      await commentController.updateComment(req, res);

      // Assert
      expect(mockValidator.isValidUUID).toHaveBeenCalledWith(commentId);
      expect(mockCommentService.updateComment).toHaveBeenCalledWith(commentId, 'user-id', content);
      expectJsonResponse(res, mockComment);
    });

    it('should call service when valid data provided', async () => {
      // Arrange
      req.params = { id: 'valid-uuid' };
      req.body = { content: 'Updated comment' };
      req.user = { userId: 'user-id' };
      const mockComment = { id: 'valid-uuid', content: 'Updated comment' };
      mockValidator.isValidUUID.mockReturnValue(true);
      mockCommentService.updateComment.mockResolvedValue(mockComment);

      // Act
      await commentController.updateComment(req, res);

      // Assert
      expect(mockCommentService.updateComment).toHaveBeenCalledWith('valid-uuid', 'user-id', 'Updated comment');
      expectJsonResponse(res, mockComment);
    });
  });

  describe('deleteComment', () => {
    it('should delete comment successfully', async () => {
      // Arrange
      const commentId = 'valid-uuid';
      
      req.params = { id: commentId };
      req.user = { userId: 'user-id' };
      mockValidator.isValidUUID.mockReturnValue(true);
      mockCommentService.deleteComment.mockResolvedValue();

      // Act
      await commentController.deleteComment(req, res);

      // Assert
      expect(mockValidator.isValidUUID).toHaveBeenCalledWith(commentId);
      expect(mockCommentService.deleteComment).toHaveBeenCalledWith(commentId, 'user-id');
      expectStatus(res, 204);
      expect(res.send).toHaveBeenCalled();
    });

    it('should return 404 for invalid UUID', async () => {
      // Arrange
      req.params = { id: 'invalid-uuid' };
      req.user = { userId: 'user-id' };
      mockValidator.isValidUUID.mockReturnValue(false);

      // Act
      await commentController.deleteComment(req, res);

      // Assert
      expectStatus(res, 404);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Not Found',
        message: 'Comment not found'
      });
    });
  });

  describe('getUserComments', () => {
    it('should get user comments successfully', async () => {
      // Arrange
      const userId = 'valid-uuid';
      const mockResult = { comments: [], pagination: { page: 1, limit: 10 } };
      
      req.params = { id: userId };
      req.query = { page: '1', limit: '10' };
      mockValidator.isValidUUID.mockReturnValue(true);
      mockCommentService.getUserComments.mockResolvedValue(mockResult);

      // Act
      await commentController.getUserComments(req, res);

      // Assert
      expect(mockValidator.isValidUUID).toHaveBeenCalledWith(userId);
      expect(mockCommentService.getUserComments).toHaveBeenCalledWith(userId, 1, 10);
      expectJsonResponse(res, mockResult);
    });

    it('should return 404 for invalid user UUID', async () => {
      // Arrange
      req.params = { id: 'invalid-uuid' };
      mockValidator.isValidUUID.mockReturnValue(false);

      // Act
      await commentController.getUserComments(req, res);

      // Assert
      expectStatus(res, 404);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Not Found',
        message: 'User not found'
      });
    });
  });
});