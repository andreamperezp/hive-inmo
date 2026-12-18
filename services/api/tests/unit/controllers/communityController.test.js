import { jest } from '@jest/globals';

// Mock de todas las dependencias
const mockCommunityService = {
    createCommunity: jest.fn(),
    getCommunities: jest.fn(),
    getCommunityById: jest.fn(),
    searchCommunities: jest.fn(),
    getCommunityStats: jest.fn(),
    requestJoinCommunity: jest.fn(),
    getCommunityRequests: jest.fn(),
    handleJoinRequest: jest.fn(),
    createInvitation: jest.fn(),
    acceptInvitation: jest.fn(),
    rejectInvitation: jest.fn(),
    rejectInvitationById: jest.fn(),
    cancelInvitation: jest.fn(),
    getUserCommunityMemberships: jest.fn(),
    getMyPendingInvitations: jest.fn(),
    getMySentInvitations: jest.fn(),
    deleteCommunity: jest.fn(),
    updateCommunity: jest.fn(),
    changeCommunityAvatar: jest.fn(),
    changeCommunityBanner: jest.fn(),
    searchUsersToInvite: jest.fn(),
    leaveCommunity: jest.fn(),
    getUserMembershipStatus: jest.fn(),
    removeMember: jest.fn(),
    getMySentRequests: jest.fn(),
    getAllMyCommunitiesRequests: jest.fn(),
    getCommunityMembers: jest.fn(),
    changeUserRole: jest.fn(),
    getCommunityAdmins: jest.fn()
};

const mockPostService = {
    getCommunityPosts: jest.fn()
};

const mockAsyncHandler = jest.fn((fn) => fn);

// Mock de módulos
jest.unstable_mockModule('../../../src/app/services/communityService.js', () => ({
    default: mockCommunityService
}));

jest.unstable_mockModule('../../../src/app/services/postService.js', () => ({
    default: mockPostService
}));

jest.unstable_mockModule('../../../src/app/utils/errorHandler.js', () => ({
    asyncHandler: mockAsyncHandler
}));

// Importar el controller después de los mocks
const { default: communityController } = await import('../../../src/app/controllers/communityController.js');

describe('CommunityController Unit Tests', () => {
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
            status: jest.fn().mockReturnThis()
        };
    });

    describe('createCommunity', () => {
        it('should create community successfully', async () => {
            // Arrange
            mockReq.body = { name: 'Test Community', bio: 'Test bio' };
            const mockCommunity = { id: 'community-id', name: 'Test Community' };
            mockCommunityService.createCommunity.mockResolvedValue(mockCommunity);

            // Act
            await communityController.createCommunity(mockReq, mockRes);

            // Assert
            expect(mockCommunityService.createCommunity).toHaveBeenCalledWith(mockReq.body, 'user-id');
            expect(mockRes.status).toHaveBeenCalledWith(201);
            expect(mockRes.json).toHaveBeenCalledWith(mockCommunity);
        });
    });

    describe('getCommunities', () => {
        it('should get communities with query parameters', async () => {
            // Arrange
            mockReq.query = { page: '1', limit: '10', sector: 'Technology' };
            const mockResult = { data: [], pagination: {} };
            mockCommunityService.getCommunities.mockResolvedValue(mockResult);

            // Act
            await communityController.getCommunities(mockReq, mockRes);

            // Assert
            expect(mockCommunityService.getCommunities).toHaveBeenCalledWith(mockReq.query);
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });
    });

    describe('getCommunity', () => {
        it('should get community by id successfully', async () => {
            // Arrange
            mockReq.params.id = 'community-id';
            const mockCommunity = { id: 'community-id', name: 'Test Community' };
            mockCommunityService.getCommunityById.mockResolvedValue(mockCommunity);

            // Act
            await communityController.getCommunity(mockReq, mockRes);

            // Assert
            expect(mockCommunityService.getCommunityById).toHaveBeenCalledWith('community-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockCommunity);
        });
    });

    describe('searchCommunities', () => {
        it('should search communities successfully', async () => {
            // Arrange
            mockReq.query = { q: 'test', page: '1', limit: '10' };
            const mockResult = { data: [], pagination: {} };
            mockCommunityService.searchCommunities.mockResolvedValue(mockResult);

            // Act
            await communityController.searchCommunities(mockReq, mockRes);

            // Assert
            expect(mockCommunityService.searchCommunities).toHaveBeenCalledWith('test', { page: '1', limit: '10', userId: 'user-id' });
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });
    });

    describe('getCommunityStats', () => {
        it('should get community stats successfully', async () => {
            // Arrange
            mockReq.params.id = 'community-id';
            const mockStats = { postsCount: 10, membersCount: 5 };
            mockCommunityService.getCommunityStats.mockResolvedValue(mockStats);

            // Act
            await communityController.getCommunityStats(mockReq, mockRes);

            // Assert
            expect(mockCommunityService.getCommunityStats).toHaveBeenCalledWith('community-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockStats);
        });
    });

    describe('requestJoinCommunity', () => {
        it('should create join request successfully', async () => {
            // Arrange
            mockReq.params.id = 'community-id';
            mockReq.body.message = 'I want to join';
            const mockRequest = { id: 'request-id', status: 'pending' };
            mockCommunityService.requestJoinCommunity.mockResolvedValue(mockRequest);

            // Act
            await communityController.requestJoinCommunity(mockReq, mockRes);

            // Assert
            expect(mockCommunityService.requestJoinCommunity).toHaveBeenCalledWith('community-id', 'user-id', 'I want to join');
            expect(mockRes.status).toHaveBeenCalledWith(201);
            expect(mockRes.json).toHaveBeenCalledWith(mockRequest);
        });
    });

    describe('getCommunityRequests', () => {
        it('should get community requests successfully', async () => {
            // Arrange
            mockReq.params.id = 'community-id';
            mockReq.query = { page: '1', limit: '10', status: 'pending' };
            const mockResult = { data: [], pagination: {} };
            mockCommunityService.getCommunityRequests.mockResolvedValue(mockResult);

            // Act
            await communityController.getCommunityRequests(mockReq, mockRes);

            // Assert
            expect(mockCommunityService.getCommunityRequests).toHaveBeenCalledWith('community-id', 'user-id', mockReq.query);
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });
    });

    describe('handleJoinRequest', () => {
        it('should handle join request successfully', async () => {
            // Arrange
            mockReq.params.requestId = 'request-id';
            mockReq.body.status = 'accepted';
            const mockRequest = { id: 'request-id', status: 'accepted' };
            mockCommunityService.handleJoinRequest.mockResolvedValue(mockRequest);

            // Act
            await communityController.handleJoinRequest(mockReq, mockRes);

            // Assert
            expect(mockCommunityService.handleJoinRequest).toHaveBeenCalledWith('request-id', 'accepted', 'user-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockRequest);
        });
    });

    describe('createInvitation', () => {
        it('should create invitation successfully', async () => {
            // Arrange
            mockReq.params.id = 'community-id';
            mockReq.params.userId = 'target-user-id';
            const mockInvitation = { id: 'invitation-id', status: 'pending' };
            mockCommunityService.createInvitation.mockResolvedValue(mockInvitation);

            // Act
            await communityController.createInvitation(mockReq, mockRes);

            // Assert
            expect(mockCommunityService.createInvitation).toHaveBeenCalledWith('community-id', 'user-id', 'target-user-id');
            expect(mockRes.status).toHaveBeenCalledWith(201);
            expect(mockRes.json).toHaveBeenCalledWith(mockInvitation);
        });
    });

    describe('acceptInvitation', () => {
        it('should accept invitation successfully', async () => {
            // Arrange
            mockReq.params.token = 'invitation-token';
            const mockResult = { message: 'Invitation accepted' };
            mockCommunityService.acceptInvitation.mockResolvedValue(mockResult);

            // Act
            await communityController.acceptInvitation(mockReq, mockRes);

            // Assert
            expect(mockCommunityService.acceptInvitation).toHaveBeenCalledWith('invitation-token', 'user-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });
    });

    describe('rejectInvitation', () => {
        it('should reject invitation by token successfully', async () => {
            // Arrange
            mockReq.params.token = 'invitation-token';
            const mockResult = { message: 'Invitation rejected' };
            mockCommunityService.rejectInvitation.mockResolvedValue(mockResult);

            // Act
            await communityController.rejectInvitation(mockReq, mockRes);

            // Assert
            expect(mockCommunityService.rejectInvitation).toHaveBeenCalledWith('invitation-token', 'user-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });
    });

    describe('rejectInvitationById', () => {
        it('should reject invitation by id successfully', async () => {
            // Arrange
            mockReq.params.invitationId = 'invitation-id';
            const mockResult = { message: 'Invitation rejected' };
            mockCommunityService.rejectInvitationById.mockResolvedValue(mockResult);

            // Act
            await communityController.rejectInvitationById(mockReq, mockRes);

            // Assert
            expect(mockCommunityService.rejectInvitationById).toHaveBeenCalledWith('invitation-id', 'user-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });
    });

    describe('updateCommunity', () => {
        it('should update community successfully', async () => {
            // Arrange
            mockReq.params.id = 'community-id';
            mockReq.body = { name: 'Updated Community', bio: 'Updated bio' };
            const mockCommunity = { id: 'community-id', name: 'Updated Community' };
            mockCommunityService.updateCommunity.mockResolvedValue(mockCommunity);

            // Act
            await communityController.updateCommunity(mockReq, mockRes);

            // Assert
            expect(mockCommunityService.updateCommunity).toHaveBeenCalledWith('community-id', mockReq.body, 'user-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockCommunity);
        });
    });

    describe('changeCommunityAvatar', () => {
        it('should change community avatar successfully', async () => {
            // Arrange
            mockReq.params.id = 'community-id';
            mockReq.body.avatarFile = 'data:image/jpeg;base64,test';
            const mockResult = { message: 'Avatar updated', avatarUrl: 'https://s3.amazonaws.com/avatar.jpg' };
            mockCommunityService.changeCommunityAvatar.mockResolvedValue(mockResult);

            // Act
            await communityController.changeCommunityAvatar(mockReq, mockRes);

            // Assert
            expect(mockCommunityService.changeCommunityAvatar).toHaveBeenCalledWith('community-id', 'data:image/jpeg;base64,test', 'user-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });
    });

    describe('changeCommunityBanner', () => {
        it('should change community banner successfully', async () => {
            // Arrange
            mockReq.params.id = 'community-id';
            mockReq.body.bannerFile = 'data:image/jpeg;base64,test';
            const mockResult = { message: 'Banner updated', bannerUrl: 'https://s3.amazonaws.com/banner.jpg' };
            mockCommunityService.changeCommunityBanner.mockResolvedValue(mockResult);

            // Act
            await communityController.changeCommunityBanner(mockReq, mockRes);

            // Assert
            expect(mockCommunityService.changeCommunityBanner).toHaveBeenCalledWith('community-id', 'data:image/jpeg;base64,test', 'user-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });
    });

    describe('getCommunityPosts', () => {
        it('should get community posts successfully', async () => {
            // Arrange
            mockReq.params.id = 'community-id';
            mockReq.query = { page: '2', limit: '5' };
            const mockResult = { data: [], pagination: {} };
            mockPostService.getCommunityPosts.mockResolvedValue(mockResult);

            // Act
            await communityController.getCommunityPosts(mockReq, mockRes);

            // Assert
            expect(mockPostService.getCommunityPosts).toHaveBeenCalledWith('community-id', 2, 5, 'user-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });

        it('should use default pagination values', async () => {
            // Arrange
            mockReq.params.id = 'community-id';
            mockReq.query = {};
            mockPostService.getCommunityPosts.mockResolvedValue({ data: [], pagination: {} });

            // Act
            await communityController.getCommunityPosts(mockReq, mockRes);

            // Assert
            expect(mockPostService.getCommunityPosts).toHaveBeenCalledWith('community-id', 1, 10, 'user-id');
        });

        it('should handle anonymous user', async () => {
            // Arrange
            mockReq.params.id = 'community-id';
            mockReq.user = null;
            mockPostService.getCommunityPosts.mockResolvedValue({ data: [], pagination: {} });

            // Act
            await communityController.getCommunityPosts(mockReq, mockRes);

            // Assert
            expect(mockPostService.getCommunityPosts).toHaveBeenCalledWith('community-id', 1, 10, null);
        });
    });

    describe('leaveCommunity', () => {
        it('should leave community successfully', async () => {
            // Arrange
            mockReq.params.id = 'community-id';
            const mockResult = { message: 'Left community successfully' };
            mockCommunityService.leaveCommunity.mockResolvedValue(mockResult);

            // Act
            await communityController.leaveCommunity(mockReq, mockRes);

            // Assert
            expect(mockCommunityService.leaveCommunity).toHaveBeenCalledWith('community-id', 'user-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });
    });

    describe('getMembershipStatus', () => {
        it('should get membership status successfully', async () => {
            // Arrange
            mockReq.params.id = 'community-id';
            const mockStatus = { status: 'approved', canLeave: true };
            mockCommunityService.getUserMembershipStatus.mockResolvedValue(mockStatus);

            // Act
            await communityController.getMembershipStatus(mockReq, mockRes);

            // Assert
            expect(mockCommunityService.getUserMembershipStatus).toHaveBeenCalledWith('community-id', 'user-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockStatus);
        });
    });

    describe('removeMember', () => {
        it('should remove member successfully', async () => {
            // Arrange
            mockReq.params.id = 'community-id';
            mockReq.params.userId = 'target-user-id';
            const mockResult = { message: 'Member removed successfully' };
            mockCommunityService.removeMember.mockResolvedValue(mockResult);

            // Act
            await communityController.removeMember(mockReq, mockRes);

            // Assert
            expect(mockCommunityService.removeMember).toHaveBeenCalledWith('community-id', 'target-user-id', 'user-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });
    });

    describe('changeUserRole', () => {
        it('should change user role successfully', async () => {
            // Arrange
            mockReq.params.id = 'community-id';
            mockReq.params.userId = 'target-user-id';
            mockReq.body.role = 'admin';
            const mockResult = { message: 'User promoted to admin', newRole: 'admin' };
            mockCommunityService.changeUserRole.mockResolvedValue(mockResult);

            // Act
            await communityController.changeUserRole(mockReq, mockRes);

            // Assert
            expect(mockCommunityService.changeUserRole).toHaveBeenCalledWith('community-id', 'target-user-id', 'admin', 'user-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });
    });

    describe('getCommunityMembers', () => {
        it('should get community members successfully', async () => {
            // Arrange
            mockReq.params.id = 'community-id';
            mockReq.query = { page: '1', limit: '10' };
            const mockResult = { data: [], pagination: {}, membersCount: 5 };
            mockCommunityService.getCommunityMembers.mockResolvedValue(mockResult);

            // Act
            await communityController.getCommunityMembers(mockReq, mockRes);

            // Assert
            expect(mockCommunityService.getCommunityMembers).toHaveBeenCalledWith('community-id', mockReq.query);
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });
    });

    describe('getCommunityAdmins', () => {
        it('should get community admins successfully', async () => {
            // Arrange
            mockReq.params.id = 'community-id';
            const mockResult = { data: [], adminsCount: 2 };
            mockCommunityService.getCommunityAdmins.mockResolvedValue(mockResult);

            // Act
            await communityController.getCommunityAdmins(mockReq, mockRes);

            // Assert
            expect(mockCommunityService.getCommunityAdmins).toHaveBeenCalledWith('community-id', 'user-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });
    });

    describe('deleteCommunity', () => {
        it('should delete community successfully', async () => {
            // Arrange
            mockReq.params.id = 'community-id';
            const mockResult = { message: 'Community deleted successfully' };
            mockCommunityService.deleteCommunity.mockResolvedValue(mockResult);

            // Act
            await communityController.deleteCommunity(mockReq, mockRes);

            // Assert
            expect(mockCommunityService.deleteCommunity).toHaveBeenCalledWith('community-id', 'user-id');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(mockResult);
        });
    });
});