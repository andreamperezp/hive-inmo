import { jest } from '@jest/globals';
import { createMockRequest, createMockResponse, expectStatus, expectJsonResponse } from '../../testHelpers.js';

// Mock del servicio
const mockPostService = {
  createPost: jest.fn(),
  updatePost: jest.fn(),
  deletePost: jest.fn(),
  getPostById: jest.fn(),
  getUserPosts: jest.fn(),
  getAllPosts: jest.fn(),
  getFeed: jest.fn(),
  getUserFeed: jest.fn(),
  getUserReactions: jest.fn()
};

// Mock del validador
const mockValidator = {
  isValidUUID: jest.fn()
};

// Mock de los módulos
jest.unstable_mockModule('../../../src/app/services/postService.js', () => ({
  default: mockPostService
}));

jest.unstable_mockModule('../../../src/app/validators/baseValidator.js', () => ({
  isValidUUID: mockValidator.isValidUUID
}));

// Importar el controlador DESPUÉS de los mocks
const { default: postController } = await import('../../../src/app/controllers/postController.js');

describe('PostController Unit Tests', () => {
  let req, res;

  beforeEach(() => {
    req = createMockRequest();
    res = createMockResponse();
    
    // Limpiar mocks
    jest.clearAllMocks();
  });

  describe('createPost', () => {
    it('should create post successfully', async () => {
      // Arrange
      const postData = { content: 'Test post', visibility: 'public' };
      const mockPost = { id: 'post-id', content: 'Test post', visibility: 'public' };
      
      req.body = postData;
      req.user = { userId: 'user-id' };
      mockPostService.createPost.mockResolvedValue(mockPost);

      // Act
      await postController.createPost(req, res);

      // Assert
      expect(mockPostService.createPost).toHaveBeenCalledWith('user-id', postData);
      expectStatus(res, 201);
      expectJsonResponse(res, mockPost);
    });

    it('should call service with correct parameters', async () => {
      // Arrange
      req.body = { content: 'Test post', visibility: 'public' };
      req.user = { userId: 'user-id' };
      const mockPost = { id: 'post-id', content: 'Test post' };
      mockPostService.createPost.mockResolvedValue(mockPost);

      // Act
      await postController.createPost(req, res);

      // Assert
      expect(mockPostService.createPost).toHaveBeenCalledWith('user-id', { content: 'Test post', visibility: 'public' });
      expectStatus(res, 201);
      expectJsonResponse(res, mockPost);
    });
  });

  describe('updatePost', () => {
    it('should update post successfully', async () => {
      // Arrange
      const postId = 'valid-uuid';
      const updateData = { content: 'Updated content' };
      const mockPost = { id: postId, content: 'Updated content' };
      
      req.params = { id: postId };
      req.body = updateData;
      req.user = { userId: 'user-id' };
      mockValidator.isValidUUID.mockReturnValue(true);
      mockPostService.updatePost.mockResolvedValue(mockPost);

      // Act
      await postController.updatePost(req, res);

      // Assert
      expect(mockValidator.isValidUUID).toHaveBeenCalledWith(postId);
      expect(mockPostService.updatePost).toHaveBeenCalledWith(postId, 'user-id', updateData);
      expectJsonResponse(res, mockPost);
    });

    it('should return 404 for invalid UUID', async () => {
      // Arrange
      req.params = { id: 'invalid-uuid' };
      req.body = { content: 'Updated content' };
      req.user = { userId: 'user-id' };
      mockValidator.isValidUUID.mockReturnValue(false);

      // Act
      await postController.updatePost(req, res);

      // Assert
      expectStatus(res, 404);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Not Found',
        message: 'Post not found'
      });
    });

    it('should call service with correct parameters', async () => {
      // Arrange
      req.params = { id: 'valid-uuid' };
      req.body = { content: 'Updated content' };
      req.user = { userId: 'user-id' };
      const mockPost = { id: 'valid-uuid', content: 'Updated content' };
      mockValidator.isValidUUID.mockReturnValue(true);
      mockPostService.updatePost.mockResolvedValue(mockPost);

      // Act
      await postController.updatePost(req, res);

      // Assert
      expect(mockValidator.isValidUUID).toHaveBeenCalledWith('valid-uuid');
      expect(mockPostService.updatePost).toHaveBeenCalledWith('valid-uuid', 'user-id', { content: 'Updated content' });
      expectJsonResponse(res, mockPost);
    });
  });

  describe('deletePost', () => {
    it('should delete post successfully', async () => {
      // Arrange
      const postId = 'valid-uuid';
      
      req.params = { id: postId };
      req.user = { userId: 'user-id' };
      mockValidator.isValidUUID.mockReturnValue(true);
      mockPostService.deletePost.mockResolvedValue();

      // Act
      await postController.deletePost(req, res);

      // Assert
      expect(mockValidator.isValidUUID).toHaveBeenCalledWith(postId);
      expect(mockPostService.deletePost).toHaveBeenCalledWith(postId, 'user-id');
      expectStatus(res, 204);
      expect(res.send).toHaveBeenCalled();
    });

    it('should return 404 for invalid UUID', async () => {
      // Arrange
      req.params = { id: 'invalid-uuid' };
      req.user = { userId: 'user-id' };
      mockValidator.isValidUUID.mockReturnValue(false);

      // Act
      await postController.deletePost(req, res);

      // Assert
      expectStatus(res, 404);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Not Found',
        message: 'Post not found'
      });
    });
  });

  describe('getPost', () => {
    it('should get post successfully', async () => {
      // Arrange
      const postId = 'valid-uuid';
      const mockPost = { id: postId, content: 'Test post' };
      
      req.params = { id: postId };
      mockValidator.isValidUUID.mockReturnValue(true);
      mockPostService.getPostById.mockResolvedValue(mockPost);

      // Act
      await postController.getPost(req, res);

      // Assert
      expect(mockValidator.isValidUUID).toHaveBeenCalledWith(postId);
      expect(mockPostService.getPostById).toHaveBeenCalledWith(postId);
      expectJsonResponse(res, mockPost);
    });

    it('should return 404 for non-existent post', async () => {
      // Arrange
      req.params = { id: 'valid-uuid' };
      mockValidator.isValidUUID.mockReturnValue(true);
      mockPostService.getPostById.mockResolvedValue(null);

      // Act
      await postController.getPost(req, res);

      // Assert
      expectStatus(res, 404);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Not Found',
        message: 'Post not found'
      });
    });
  });

  describe('getAllPosts', () => {
    it('should get all posts successfully', async () => {
      // Arrange
      const mockResult = { posts: [], pagination: { page: 1, limit: 10 } };
      
      req.query = { page: '1', limit: '10' };
      req.user = { userId: 'user-id' };
      mockPostService.getAllPosts.mockResolvedValue(mockResult);

      // Act
      await postController.getAllPosts(req, res);

      // Assert
      expect(mockPostService.getAllPosts).toHaveBeenCalledWith(1, 10, 'user-id');
      expectJsonResponse(res, mockResult);
    });

    it('should use default pagination values', async () => {
      // Arrange
      const mockResult = { posts: [], pagination: { page: 1, limit: 10 } };
      
      req.query = {};
      req.user = { userId: 'user-id' };
      mockPostService.getAllPosts.mockResolvedValue(mockResult);

      // Act
      await postController.getAllPosts(req, res);

      // Assert
      expect(mockPostService.getAllPosts).toHaveBeenCalledWith(1, 10, 'user-id');
    });
  });

  describe('getUserPosts', () => {
    it('should get user posts successfully', async () => {
      // Arrange
      const userId = 'valid-uuid';
      const mockResult = { posts: [], pagination: { page: 1, limit: 10 } };
      
      req.params = { id: userId };
      req.query = { page: '1', limit: '10' };
      req.user = { userId: 'current-user-id' };
      mockValidator.isValidUUID.mockReturnValue(true);
      mockPostService.getUserPosts.mockResolvedValue(mockResult);

      // Act
      await postController.getUserPosts(req, res);

      // Assert
      expect(mockValidator.isValidUUID).toHaveBeenCalledWith(userId);
      expect(mockPostService.getUserPosts).toHaveBeenCalledWith(userId, 1, 10, 'current-user-id');
      expectJsonResponse(res, mockResult);
    });

    it('should return 404 for invalid user UUID', async () => {
      // Arrange
      req.params = { id: 'invalid-uuid' };
      mockValidator.isValidUUID.mockReturnValue(false);

      // Act
      await postController.getUserPosts(req, res);

      // Assert
      expectStatus(res, 404);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Not Found',
        message: 'User not found'
      });
    });
  });
});