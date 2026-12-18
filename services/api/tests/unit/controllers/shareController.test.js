import { jest } from '@jest/globals';

// Mock de todas las dependencias
const mockShareService = {
    sharePost: jest.fn(),
    shareShare: jest.fn(),
    getUserShares: jest.fn(),
    deleteShare: jest.fn(),
    updateShare: jest.fn(),
    getShareById: jest.fn()
};

const mockAsyncHandler = jest.fn((fn) => fn);

// Mock de módulos
jest.unstable_mockModule('../../../src/app/services/shareService.js', () => ({
    default: mockShareService
}));

jest.unstable_mockModule('../../../src/app/utils/errorHandler.js', () => ({
    asyncHandler: mockAsyncHandler
}));

// Importar el controller después de los mocks
const { default: shareController } = await import('../../../src/app/controllers/shareController.js');

describe('ShareController Unit Tests', () => {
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

    describe('sharePost', () => {
        it('should share post successfully', async () => {
            // Arrange
            mockReq.params.id = 'post-id';
            mockReq.body = { content: 'Sharing this post!', visibility: 'public' };
            
            const mockShare = { id: 'share-id', content: 'Sharing this post!', type: 'share' };
            mockShareService.sharePost.mockResolvedValue(mockShare);

            // Act
            await shareController.sharePost(mockReq, mockRes);

            // Assert
            expect(mockShareService.sharePost).toHaveBeenCalledWith('user-id', 'post-id', 'Sharing this post!', 'public');
            expect(mockRes.status).toHaveBeenCalledWith(201);
            expect(mockRes.json).toHaveBeenCalledWith(mockShare);
        });

        it('should use default visibility when not provided', async () => {
            // Arrange
            mockReq.params.id = 'post-id';
            mockReq.body = { content: 'Sharing this post!' };
            mockShareService.sharePost.mockResolvedValue({});

            // Act
            await shareController.sharePost(mockReq, mockRes);

            // Assert
            expect(mockShareService.sharePost).toHaveBeenCalledWith('user-id', 'post-id', 'Sharing this post!', 'public');
        });

        it('should handle "Cannot share your own post" error', async () => {
            // Arrange
            mockReq.params.id = 'post-id';
            mockReq.body = { content: 'Sharing my own post' };
            mockShareService.sharePost.mockRejectedValue(new Error('Cannot share your own post'));

            // Act
            await shareController.sharePost(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(400);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Bad Request',
                message: 'No puedes compartir tu propio post'
            });
        });

        it('should handle "Post already shared" error', async () => {
            // Arrange
            mockReq.params.id = 'post-id';
            mockReq.body = { content: 'Sharing again' };
            mockShareService.sharePost.mockRejectedValue(new Error('Post already shared'));

            // Act
            await shareController.sharePost(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(409);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Conflict',
                message: 'Ya has compartido este post'
            });
        });

        it('should handle "Post not found" error', async () => {
            // Arrange
            mockReq.params.id = 'nonexistent-post-id';
            mockReq.body = { content: 'Sharing' };
            mockShareService.sharePost.mockRejectedValue(new Error('Post not found'));

            // Act
            await shareController.sharePost(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(404);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Not Found',
                message: 'Post no encontrado'
            });
        });

        it('should rethrow other errors', async () => {
            // Arrange
            mockReq.params.id = 'post-id';
            mockReq.body = { content: 'Sharing' };
            const otherError = new Error('Database error');
            mockShareService.sharePost.mockRejectedValue(otherError);

            // Act & Assert
            await expect(shareController.sharePost(mockReq, mockRes)).rejects.toThrow('Database error');
        });
    });

    describe('shareShare', () => {
        it('should share share successfully', async () => {
            // Arrange
            mockReq.params.id = 'share-id';
            mockReq.body = { content: 'Re-sharing!', visibility: 'private' };
            
            const mockShare = { id: 'new-share-id', content: 'Re-sharing!', type: 'share' };
            mockShareService.shareShare.mockResolvedValue(mockShare);

            // Act
            await shareController.shareShare(mockReq, mockRes);

            // Assert
            expect(mockShareService.shareShare).toHaveBeenCalledWith('user-id', 'share-id', 'Re-sharing!', 'private');
            expect(mockRes.status).toHaveBeenCalledWith(201);
            expect(mockRes.json).toHaveBeenCalledWith(mockShare);
        });

        it('should handle empty body', async () => {
            // Arrange
            mockReq.params.id = 'share-id';
            mockReq.body = null;
            mockShareService.shareShare.mockResolvedValue({});

            // Act
            await shareController.shareShare(mockReq, mockRes);

            // Assert
            expect(mockShareService.shareShare).toHaveBeenCalledWith('user-id', 'share-id', undefined, 'public');
        });

        it('should handle "Cannot share your own share" error', async () => {
            // Arrange
            mockReq.params.id = 'share-id';
            mockReq.body = {};
            mockShareService.shareShare.mockRejectedValue(new Error('Cannot share your own share'));

            // Act
            await shareController.shareShare(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(400);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Bad Request',
                message: 'No puedes compartir tu propio share'
            });
        });

        it('should handle "Share already shared" error', async () => {
            // Arrange
            mockReq.params.id = 'share-id';
            mockReq.body = {};
            mockShareService.shareShare.mockRejectedValue(new Error('Share already shared'));

            // Act
            await shareController.shareShare(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(409);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Conflict',
                message: 'Ya has compartido este share'
            });
        });

        it('should handle "Share not found" error', async () => {
            // Arrange
            mockReq.params.id = 'nonexistent-share-id';
            mockReq.body = {};
            mockShareService.shareShare.mockRejectedValue(new Error('Share not found'));

            // Act
            await shareController.shareShare(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(404);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Not Found',
                message: 'Share no encontrado'
            });
        });
    });

    describe('getUserShares', () => {
        it('should get user shares successfully', async () => {
            // Arrange
            mockReq.params.id = 'target-user-id';
            mockReq.query = { page: '2', limit: '5' };
            
            const mockResult = {
                shares: [{ id: 'share-1', content: 'User share' }],
                pagination: { page: 2, limit: 5, total: 10, pages: 2 }
            };
            mockShareService.getUserShares.mockResolvedValue(mockResult);

            // Act
            await shareController.getUserShares(mockReq, mockRes);

            // Assert
            expect(mockShareService.getUserShares).toHaveBeenCalledWith('target-user-id', '2', '5', 'user-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });

        it('should use default pagination values', async () => {
            // Arrange
            mockReq.params.id = 'target-user-id';
            mockReq.query = {};
            mockShareService.getUserShares.mockResolvedValue({ shares: [], pagination: {} });

            // Act
            await shareController.getUserShares(mockReq, mockRes);

            // Assert
            expect(mockShareService.getUserShares).toHaveBeenCalledWith('target-user-id', 1, 10, 'user-id');
        });

        it('should handle anonymous user', async () => {
            // Arrange
            mockReq.params.id = 'target-user-id';
            mockReq.user = null;
            mockShareService.getUserShares.mockResolvedValue({ shares: [], pagination: {} });

            // Act
            await shareController.getUserShares(mockReq, mockRes);

            // Assert
            expect(mockShareService.getUserShares).toHaveBeenCalledWith('target-user-id', 1, 10, null);
        });
    });

    describe('getMyShares', () => {
        it('should get my shares successfully', async () => {
            // Arrange
            mockReq.query = { page: '1', limit: '15' };
            
            const mockResult = {
                shares: [{ id: 'my-share-1', content: 'My share' }],
                pagination: { page: 1, limit: 15, total: 5, pages: 1 }
            };
            mockShareService.getUserShares.mockResolvedValue(mockResult);

            // Act
            await shareController.getMyShares(mockReq, mockRes);

            // Assert
            expect(mockShareService.getUserShares).toHaveBeenCalledWith('user-id', '1', '15', 'user-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });
    });

    describe('deleteShare', () => {
        it('should delete share successfully', async () => {
            // Arrange
            mockReq.params.id = 'share-id';
            
            const mockResult = { message: 'Share deleted successfully' };
            mockShareService.deleteShare.mockResolvedValue(mockResult);

            // Act
            await shareController.deleteShare(mockReq, mockRes);

            // Assert
            expect(mockShareService.deleteShare).toHaveBeenCalledWith('share-id', 'user-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });

        it('should handle "Share not found" error', async () => {
            // Arrange
            mockReq.params.id = 'nonexistent-share-id';
            mockShareService.deleteShare.mockRejectedValue(new Error('Share not found'));

            // Act
            await shareController.deleteShare(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(404);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Not Found',
                message: 'Share no encontrado'
            });
        });

        it('should handle "Not authorized to delete this share" error', async () => {
            // Arrange
            mockReq.params.id = 'share-id';
            mockShareService.deleteShare.mockRejectedValue(new Error('Not authorized to delete this share'));

            // Act
            await shareController.deleteShare(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(403);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Forbidden',
                message: 'No tienes permisos para eliminar este share'
            });
        });

        it('should rethrow other errors', async () => {
            // Arrange
            mockReq.params.id = 'share-id';
            const otherError = new Error('Database error');
            mockShareService.deleteShare.mockRejectedValue(otherError);

            // Act & Assert
            await expect(shareController.deleteShare(mockReq, mockRes)).rejects.toThrow('Database error');
        });
    });

    describe('updateShare', () => {
        it('should update share successfully', async () => {
            // Arrange
            mockReq.params.id = 'share-id';
            mockReq.body = { content: 'Updated content', visibility: 'private' };
            
            const mockShare = { id: 'share-id', content: 'Updated content', visibility: 'private' };
            mockShareService.updateShare.mockResolvedValue(mockShare);

            // Act
            await shareController.updateShare(mockReq, mockRes);

            // Assert
            expect(mockShareService.updateShare).toHaveBeenCalledWith('share-id', 'user-id', {
                content: 'Updated content',
                visibility: 'private'
            });
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockShare);
        });

        it('should handle partial updates', async () => {
            // Arrange
            mockReq.params.id = 'share-id';
            mockReq.body = { content: 'Only content updated' };
            mockShareService.updateShare.mockResolvedValue({});

            // Act
            await shareController.updateShare(mockReq, mockRes);

            // Assert
            expect(mockShareService.updateShare).toHaveBeenCalledWith('share-id', 'user-id', {
                content: 'Only content updated',
                visibility: undefined
            });
        });

        it('should handle "Share not found" error', async () => {
            // Arrange
            mockReq.params.id = 'nonexistent-share-id';
            mockReq.body = { content: 'Updated' };
            mockShareService.updateShare.mockRejectedValue(new Error('Share not found'));

            // Act
            await shareController.updateShare(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(404);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Not Found',
                message: 'Share no encontrado'
            });
        });

        it('should handle "Not authorized to update this share" error', async () => {
            // Arrange
            mockReq.params.id = 'share-id';
            mockReq.body = { content: 'Updated' };
            mockShareService.updateShare.mockRejectedValue(new Error('Not authorized to update this share'));

            // Act
            await shareController.updateShare(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(403);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Forbidden',
                message: 'No tienes permisos para actualizar este share'
            });
        });

        it('should rethrow other errors', async () => {
            // Arrange
            mockReq.params.id = 'share-id';
            mockReq.body = { content: 'Updated' };
            const otherError = new Error('Database error');
            mockShareService.updateShare.mockRejectedValue(otherError);

            // Act & Assert
            await expect(shareController.updateShare(mockReq, mockRes)).rejects.toThrow('Database error');
        });
    });

    describe('getShare', () => {
        it('should get share successfully', async () => {
            // Arrange
            mockReq.params.id = 'share-id';
            
            const mockShare = {
                id: 'share-id',
                content: 'Share content',
                user: { id: 'user-id', firstName: 'User' },
                post: { id: 'post-id', content: 'Original post' }
            };
            mockShareService.getShareById.mockResolvedValue(mockShare);

            // Act
            await shareController.getShare(mockReq, mockRes);

            // Assert
            expect(mockShareService.getShareById).toHaveBeenCalledWith('share-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockShare);
        });

        it('should handle "Share not found" error', async () => {
            // Arrange
            mockReq.params.id = 'nonexistent-share-id';
            mockShareService.getShareById.mockRejectedValue(new Error('Share not found'));

            // Act
            await shareController.getShare(mockReq, mockRes);

            // Assert
            expect(mockRes.status).toHaveBeenCalledWith(404);
            expect(mockRes.json).toHaveBeenCalledWith({
                error: 'Not Found',
                message: 'Share no encontrado'
            });
        });

        it('should rethrow other errors', async () => {
            // Arrange
            mockReq.params.id = 'share-id';
            const otherError = new Error('Database error');
            mockShareService.getShareById.mockRejectedValue(otherError);

            // Act & Assert
            await expect(shareController.getShare(mockReq, mockRes)).rejects.toThrow('Database error');
        });
    });
});