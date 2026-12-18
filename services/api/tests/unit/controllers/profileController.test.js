import { jest } from '@jest/globals';
import { createMockRequest, createMockResponse, expectStatus, expectJsonResponse } from '../../testHelpers.js';

// Mock de los servicios y dependencias
const mockProfileService = {
  getFullUserProfile: jest.fn(),
  getPublicUserProfile: jest.fn(),
  updateUserProfile: jest.fn(),
  updateAvatar: jest.fn(),
  updateBanner: jest.fn(),
  changePassword: jest.fn(),
  changeEmail: jest.fn(),
  getUserStats: jest.fn()
};

const mockUploadToS3 = jest.fn();

// Mock de los módulos
jest.unstable_mockModule('../../../src/app/services/profileService.js', () => ({
  default: mockProfileService
}));

jest.unstable_mockModule('../../../src/app/middlewares/uploadToS3.js', () => ({
  default: mockUploadToS3
}));

jest.unstable_mockModule('../../../src/app/utils/errorHandler.js', () => ({
  asyncHandler: (fn) => fn
}));

jest.unstable_mockModule('bcrypt', () => ({
  default: {
    compare: jest.fn(),
    hash: jest.fn()
  }
}));

// Importar el controlador DESPUÉS de los mocks
const { default: profileController } = await import('../../../src/app/controllers/profileController.js');

describe('ProfileController Unit Tests', () => {
  let req, res;

  beforeEach(() => {
    req = createMockRequest();
    res = createMockResponse();
    
    // Limpiar mocks
    jest.clearAllMocks();
  });

  describe('getMyProfile', () => {
    it('should get own profile successfully', async () => {
      // Arrange
      const mockProfile = { id: 'user-id', firstName: 'Test', lastName: 'User' };
      
      req.user = { userId: 'user-id' };
      mockProfileService.getFullUserProfile.mockResolvedValue(mockProfile);

      // Act
      await profileController.getMyProfile(req, res);

      // Assert
      expect(mockProfileService.getFullUserProfile).toHaveBeenCalledWith('user-id');
      expectStatus(res, 200);
      expectJsonResponse(res, mockProfile);
    });

    it('should return 404 for non-existent profile', async () => {
      // Arrange
      req.user = { userId: 'user-id' };
      mockProfileService.getFullUserProfile.mockResolvedValue(null);

      // Act
      await profileController.getMyProfile(req, res);

      // Assert
      expectStatus(res, 404);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Not Found',
        message: 'Profile not found'
      });
    });
  });

  describe('getUserProfile', () => {
    it('should get user profile by ID successfully', async () => {
      // Arrange
      const userId = 'target-user-id';
      const mockProfile = { id: userId, firstName: 'Target', lastName: 'User' };
      
      req.params = { id: userId };
      mockProfileService.getPublicUserProfile.mockResolvedValue(mockProfile);

      // Act
      await profileController.getUserProfile(req, res);

      // Assert
      expect(mockProfileService.getPublicUserProfile).toHaveBeenCalledWith(userId);
      expectStatus(res, 200);
      expectJsonResponse(res, mockProfile);
    });

    it('should return 404 for non-existent user', async () => {
      // Arrange
      req.params = { id: 'non-existent-id' };
      mockProfileService.getPublicUserProfile.mockResolvedValue(null);

      // Act
      await profileController.getUserProfile(req, res);

      // Assert
      expectStatus(res, 404);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Not Found',
        message: 'User not found'
      });
    });
  });

  describe('updateProfile', () => {
    it('should update profile successfully', async () => {
      // Arrange
      const updateData = { firstName: 'Updated', lastName: 'Name' };
      const mockUpdatedProfile = { id: 'user-id', ...updateData };
      
      req.user = { userId: 'user-id' };
      req.body = updateData;
      mockProfileService.updateUserProfile.mockResolvedValue(mockUpdatedProfile);

      // Act
      await profileController.updateProfile(req, res);

      // Assert
      expect(mockProfileService.updateUserProfile).toHaveBeenCalledWith('user-id', updateData);
      expectStatus(res, 200);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Profile updated successfully',
        profile: mockUpdatedProfile
      });
    });
  });

  describe('changeAvatar', () => {
    it('should change avatar successfully', async () => {
      // Arrange
      const avatarFile = 'base64-avatar-data';
      const avatarUrl = 'https://s3.amazonaws.com/avatar.jpg';
      
      req.user = { userId: 'user-id' };
      req.body = { avatarFile };
      mockUploadToS3.mockResolvedValue(avatarUrl);
      mockProfileService.updateAvatar.mockResolvedValue();

      // Act
      await profileController.changeAvatar(req, res);

      // Assert
      expect(mockUploadToS3).toHaveBeenCalledWith('avatars', avatarFile, 'user-id-avatar');
      expect(mockProfileService.updateAvatar).toHaveBeenCalledWith('user-id', avatarUrl);
      expectStatus(res, 200);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Avatar updated successfully',
        avatarUrl
      });
    });

    it('should return 422 for missing avatar file', async () => {
      // Arrange
      req.user = { userId: 'user-id' };
      req.body = {};

      // Act
      await profileController.changeAvatar(req, res);

      // Assert
      expectStatus(res, 422);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Validation Error',
        message: 'Avatar file is required'
      });
    });
  });

  describe('changeBanner', () => {
    it('should change banner successfully', async () => {
      // Arrange
      const bannerFile = 'base64-banner-data';
      const bannerUrl = 'https://s3.amazonaws.com/banner.jpg';
      
      req.user = { userId: 'user-id' };
      req.body = { bannerFile };
      mockUploadToS3.mockResolvedValue(bannerUrl);
      mockProfileService.updateBanner.mockResolvedValue();

      // Act
      await profileController.changeBanner(req, res);

      // Assert
      expect(mockUploadToS3).toHaveBeenCalledWith('banners', bannerFile, 'user-id-banner');
      expect(mockProfileService.updateBanner).toHaveBeenCalledWith('user-id', bannerUrl);
      expectStatus(res, 200);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Banner updated successfully',
        bannerUrl
      });
    });

    it('should return 422 for missing banner file', async () => {
      // Arrange
      req.user = { userId: 'user-id' };
      req.body = {};

      // Act
      await profileController.changeBanner(req, res);

      // Assert
      expectStatus(res, 422);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Validation Error',
        message: 'Banner file is required'
      });
    });
  });

  describe('changePassword', () => {
    it('should change password successfully', async () => {
      // Arrange
      const passwordData = { currentPassword: 'old123', newPassword: 'new123' };
      
      req.user = { userId: 'user-id' };
      req.body = passwordData;
      mockProfileService.changePassword.mockResolvedValue();

      // Act
      await profileController.changePassword(req, res);

      // Assert
      expect(mockProfileService.changePassword).toHaveBeenCalledWith('user-id', 'old123', 'new123');
      expectStatus(res, 200);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Password changed successfully'
      });
    });
  });

  describe('changeEmail', () => {
    it('should change email successfully', async () => {
      // Arrange
      const newEmail = 'new@example.com';
      
      req.user = { userId: 'user-id' };
      req.body = { email: newEmail };
      mockProfileService.changeEmail.mockResolvedValue();

      // Act
      await profileController.changeEmail(req, res);

      // Assert
      expect(mockProfileService.changeEmail).toHaveBeenCalledWith('user-id', newEmail);
      expectStatus(res, 200);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Email updated successfully. Please verify your new email address.'
      });
    });
  });

  describe('getUserStats', () => {
    it('should get user stats successfully', async () => {
      // Arrange
      const mockStats = { posts: 10, followers: 5, following: 3 };
      
      req.user = { userId: 'user-id' };
      mockProfileService.getUserStats.mockResolvedValue(mockStats);

      // Act
      await profileController.getUserStats(req, res);

      // Assert
      expect(mockProfileService.getUserStats).toHaveBeenCalledWith('user-id');
      expectStatus(res, 200);
      expectJsonResponse(res, mockStats);
    });
  });
});