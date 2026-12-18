import { jest } from '@jest/globals';

// Mock del service
const mockAdminService = {
    getAllUsers: jest.fn(),
    getUserDetails: jest.fn(),
    toggleUserStatus: jest.fn(),
    deleteUser: jest.fn(),
    changeUserRole: jest.fn(),
    updateUserProfile: jest.fn(),
    forceLogout: jest.fn(),
    moderatePost: jest.fn(),
    sendWarningNotification: jest.fn(),
    getAllUsersForApproval: jest.fn(),
    getAllPostsForApproval: jest.fn(),
    updatePostApproval: jest.fn(),
    getUserStats: jest.fn(),
    getAllPosts: jest.fn(),
    getPostDetails: jest.fn(),
    deletePost: jest.fn(),
    getContentStats: jest.fn(),
    getModerationHistory: jest.fn(),
    getDashboardMetrics: jest.fn(),
    getActivityReport: jest.fn(),
    exportData: jest.fn()
};

// Mock de módulos
jest.unstable_mockModule('../../../src/app/services/adminService.js', () => ({
    default: mockAdminService
}));

jest.unstable_mockModule('../../../src/app/utils/errorHandler.js', () => ({
    asyncHandler: (fn) => fn
}));

// Importar el controller después de los mocks
const { default: adminController } = await import('../../../src/app/controllers/adminController.js');

describe('AdminController Unit Tests', () => {
    let mockReq, mockRes;

    beforeEach(() => {
        jest.clearAllMocks();
        
        mockReq = {
            params: {},
            query: {},
            body: {},
            user: { userId: 'admin-id' }
        };
        
        mockRes = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
            send: jest.fn(),
            setHeader: jest.fn()
        };
    });

    describe('getAllUsers', () => {
        it('should get all users with default pagination', async () => {
            // Arrange
            const mockResult = {
                data: [{ id: 'user-1', email: 'test@test.com' }],
                pagination: { page: 1, limit: 10, total: 1 }
            };
            mockAdminService.getAllUsers.mockResolvedValue(mockResult);

            // Act
            await adminController.getAllUsers(mockReq, mockRes);

            // Assert
            expect(mockAdminService.getAllUsers).toHaveBeenCalledWith(1, 10, {});
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });

        it('should apply filters from query parameters', async () => {
            // Arrange
            mockReq.query = {
                page: '2',
                limit: '20',
                role: 'persona',
                status: 'active',
                search: 'john'
            };
            const mockResult = { data: [], pagination: {} };
            mockAdminService.getAllUsers.mockResolvedValue(mockResult);

            // Act
            await adminController.getAllUsers(mockReq, mockRes);

            // Assert
            expect(mockAdminService.getAllUsers).toHaveBeenCalledWith('2', '20', {
                role: 'persona',
                status: 'active',
                search: 'john'
            });
        });
    });

    describe('getUserDetails', () => {
        it('should get user details by id', async () => {
            // Arrange
            mockReq.params.id = 'user-id';
            const mockUser = { id: 'user-id', email: 'test@test.com' };
            mockAdminService.getUserDetails.mockResolvedValue(mockUser);

            // Act
            await adminController.getUserDetails(mockReq, mockRes);

            // Assert
            expect(mockAdminService.getUserDetails).toHaveBeenCalledWith('user-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockUser);
        });
    });

    describe('toggleUserStatus', () => {
        it('should toggle user status', async () => {
            // Arrange
            mockReq.params.id = 'user-id';
            mockReq.body.isActive = false;
            const mockResult = { message: 'User deactivated successfully' };
            mockAdminService.toggleUserStatus.mockResolvedValue(mockResult);

            // Act
            await adminController.toggleUserStatus(mockReq, mockRes);

            // Assert
            expect(mockAdminService.toggleUserStatus).toHaveBeenCalledWith('user-id', false, 'admin-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });
    });

    describe('deleteUser', () => {
        it('should delete user', async () => {
            // Arrange
            mockReq.params.id = 'user-id';
            const mockResult = { message: 'User deleted successfully' };
            mockAdminService.deleteUser.mockResolvedValue(mockResult);

            // Act
            await adminController.deleteUser(mockReq, mockRes);

            // Assert
            expect(mockAdminService.deleteUser).toHaveBeenCalledWith('user-id', 'admin-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });
    });

    describe('changeUserRole', () => {
        it('should change user role', async () => {
            // Arrange
            mockReq.params.id = 'user-id';
            mockReq.body.roleKey = 'empresa';
            const mockResult = { message: 'User role updated successfully' };
            mockAdminService.changeUserRole.mockResolvedValue(mockResult);

            // Act
            await adminController.changeUserRole(mockReq, mockRes);

            // Assert
            expect(mockAdminService.changeUserRole).toHaveBeenCalledWith('user-id', 'empresa', 'admin-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });
    });

    describe('moderatePost', () => {
        it('should moderate post with edit action', async () => {
            // Arrange
            mockReq.params.id = 'post-id';
            mockReq.body = {
                action: 'edit',
                content: 'Edited content',
                reason: 'Inappropriate language'
            };
            const mockResult = { message: 'Post edit successfully' };
            mockAdminService.moderatePost.mockResolvedValue(mockResult);

            // Act
            await adminController.moderatePost(mockReq, mockRes);

            // Assert
            expect(mockAdminService.moderatePost).toHaveBeenCalledWith('post-id', 'admin-id', {
                action: 'edit',
                content: 'Edited content',
                reason: 'Inappropriate language'
            });
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });
    });

    describe('sendWarningNotification', () => {
        it('should send warning notification', async () => {
            // Arrange
            mockReq.params.id = 'user-id';
            mockReq.body = {
                type: 'content_violation',
                content: 'Your post violates guidelines',
                img_moderation: 'base64image'
            };
            const mockResult = { userId: 'user-id', warningType: 'content_violation' };
            mockAdminService.sendWarningNotification.mockResolvedValue(mockResult);

            // Act
            await adminController.sendWarningNotification(mockReq, mockRes);

            // Assert
            expect(mockAdminService.sendWarningNotification).toHaveBeenCalledWith('user-id', 'admin-id', {
                type: 'content_violation',
                content: 'Your post violates guidelines',
                img_moderation: 'base64image'
            });
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith({
                message: 'Warning notification sent successfully',
                userId: 'user-id',
                warningType: 'content_violation'
            });
        });
    });

    describe('forceLogout', () => {
        it('should force logout user', async () => {
            // Arrange
            mockReq.params.id = 'user-id';
            const mockResult = { message: 'User sessions terminated successfully' };
            mockAdminService.forceLogout.mockResolvedValue(mockResult);

            // Act
            await adminController.forceLogout(mockReq, mockRes);

            // Assert
            expect(mockAdminService.forceLogout).toHaveBeenCalledWith('user-id', 'admin-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });
    });

    describe('getAllPostsForApproval', () => {
        it('should get posts for approval with filters', async () => {
            // Arrange
            mockReq.query = {
                page: '1',
                limit: '10',
                status: 'pending',
                dateFrom: '2024-01-01',
                search: 'test'
            };
            const mockResult = { data: [], pagination: {} };
            mockAdminService.getAllPostsForApproval.mockResolvedValue(mockResult);

            // Act
            await adminController.getAllPostsForApproval(mockReq, mockRes);

            // Assert
            expect(mockAdminService.getAllPostsForApproval).toHaveBeenCalledWith('1', '10', {
                status: 'pending',
                dateFrom: '2024-01-01',
                search: 'test'
            });
        });
    });

    describe('updatePostApproval', () => {
        it('should update post approval status', async () => {
            // Arrange
            mockReq.params.id = 'post-id';
            mockReq.body = { status: 'approved', reason: 'Content is appropriate' };
            const mockResult = { message: 'Post approved successfully' };
            mockAdminService.updatePostApproval.mockResolvedValue(mockResult);

            // Act
            await adminController.updatePostApproval(mockReq, mockRes);

            // Assert
            expect(mockAdminService.updatePostApproval).toHaveBeenCalledWith('post-id', 'approved', 'Content is appropriate', 'admin-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });
    });

    describe('getUserStats', () => {
        it('should get user statistics', async () => {
            // Arrange
            const mockStats = {
                total: 100,
                active: 80,
                inactive: 15,
                deleted: 5
            };
            mockAdminService.getUserStats.mockResolvedValue(mockStats);

            // Act
            await adminController.getUserStats(mockReq, mockRes);

            // Assert
            expect(mockAdminService.getUserStats).toHaveBeenCalled();
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockStats);
        });
    });

    describe('getDashboard', () => {
        it('should get dashboard metrics', async () => {
            // Arrange
            const mockMetrics = {
                users: { total: 100 },
                content: { posts: 50 },
                activity: { last24h: 10 }
            };
            mockAdminService.getDashboardMetrics.mockResolvedValue(mockMetrics);

            // Act
            await adminController.getDashboard(mockReq, mockRes);

            // Assert
            expect(mockAdminService.getDashboardMetrics).toHaveBeenCalled();
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockMetrics);
        });
    });

    describe('getActivityReport', () => {
        it('should get activity report with default period', async () => {
            // Arrange
            const mockReport = {
                period: '7d',
                daily: [],
                users: { newRegistrations: 5 }
            };
            mockAdminService.getActivityReport.mockResolvedValue(mockReport);

            // Act
            await adminController.getActivityReport(mockReq, mockRes);

            // Assert
            expect(mockAdminService.getActivityReport).toHaveBeenCalledWith('7d');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockReport);
        });

        it('should get activity report with custom period', async () => {
            // Arrange
            mockReq.query.period = '30d';
            const mockReport = { period: '30d' };
            mockAdminService.getActivityReport.mockResolvedValue(mockReport);

            // Act
            await adminController.getActivityReport(mockReq, mockRes);

            // Assert
            expect(mockAdminService.getActivityReport).toHaveBeenCalledWith('30d');
        });
    });

    describe('exportData', () => {
        it('should export data as CSV', async () => {
            // Arrange
            mockReq.params.type = 'users';
            mockReq.query.format = 'csv';
            const mockExport = {
                content: 'id,email,name\n1,test@test.com,John',
                filename: 'users-export.csv',
                contentType: 'text/csv'
            };
            mockAdminService.exportData.mockResolvedValue(mockExport);

            // Act
            await adminController.exportData(mockReq, mockRes);

            // Assert
            expect(mockAdminService.exportData).toHaveBeenCalledWith('users', 'csv', mockReq.query);
            expect(mockRes.setHeader).toHaveBeenCalledWith('Content-Type', 'text/csv');
            expect(mockRes.setHeader).toHaveBeenCalledWith('Content-Disposition', 'attachment; filename="users-export.csv"');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.send).toHaveBeenCalledWith(mockExport.content);
        });

        it('should export data as JSON', async () => {
            // Arrange
            mockReq.params.type = 'posts';
            mockReq.query.format = 'json';
            const mockExport = {
                headers: ['id', 'content'],
                data: [['1', 'Test post']]
            };
            mockAdminService.exportData.mockResolvedValue(mockExport);

            // Act
            await adminController.exportData(mockReq, mockRes);

            // Assert
            expect(mockAdminService.exportData).toHaveBeenCalledWith('posts', 'json', mockReq.query);
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockExport);
        });
    });
});