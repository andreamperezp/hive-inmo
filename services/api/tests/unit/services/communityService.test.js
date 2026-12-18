import { jest } from '@jest/globals';

// Mock de todas las dependencias
const mockDbManager = {
    models: {
        User: {
            findByPk: jest.fn(),
            findAll: jest.fn(),
            findAndCountAll: jest.fn(),
            unscoped: jest.fn(() => ({
                findAll: jest.fn().mockResolvedValue([
                    {
                        id: 'creator-1',
                        firstName: 'Creator',
                        lastName: 'One',
                        avatarUrl: null,
                        role: { key: 'empresa', name: 'Empresa' },
                        businessProfile: { representative: 'Rep One' }
                    }
                ])
            }))
        },
        Role: {},
        Community: {
            findByPk: jest.fn(),
            findOne: jest.fn(),
            findAll: jest.fn(),
            findAndCountAll: jest.fn(),
            create: jest.fn(),
            update: jest.fn()
        },
        CommunityRequest: {
            findOne: jest.fn(),
            findAll: jest.fn(),
            findAndCountAll: jest.fn(),
            findByPk: jest.fn(),
            create: jest.fn(),
            count: jest.fn()
        },
        CommunityInvitation: {
            findOne: jest.fn(),
            findAll: jest.fn(),
            findAndCountAll: jest.fn(),
            create: jest.fn()
        },
        CommunityAdmin: {
            findOne: jest.fn(),
            findAll: jest.fn(),
            create: jest.fn()
        },
        Post: {
            count: jest.fn()
        },
        BusinessProfile: {}
    },
    sequelize: {
        Op: {
            or: Symbol('or'),
            iLike: Symbol('iLike'),
            notIn: Symbol('notIn'),
            in: Symbol('in'),
            gt: Symbol('gt')
        }
    }
};

const mockFormatters = {
    formatCommunityResponse: jest.fn((community, creator, participantsCount) => ({
        id: community.id,
        name: community.name,
        creator: { id: creator.id, firstName: creator.firstName },
        participantsCount: participantsCount || 0
    })),
    formatCommunityRequestResponse: jest.fn((request, user) => ({
        id: request?.id || 'mock-id',
        status: request?.status || 'pending',
        user: { id: user?.id || 'mock-user-id', firstName: user?.firstName || 'Mock User' }
    }))
};

const mockEmailService = {
    sendCommunityJoinRequest: jest.fn(),
    sendCommunityRequestAccepted: jest.fn(),
    sendCommunityInvitation: jest.fn()
};

const mockUploadToS3 = jest.fn();

// Mock de módulos
jest.unstable_mockModule('../../../src/database/manager.js', () => ({
    default: mockDbManager
}));

jest.unstable_mockModule('../../../src/app/utils/responseFormatter.js', () => mockFormatters);

jest.unstable_mockModule('../../../src/app/services/emailService.js', () => ({
    default: mockEmailService
}));

jest.unstable_mockModule('../../../src/app/middlewares/uploadToS3.js', () => ({
    default: mockUploadToS3
}));

// Importar el service después de los mocks
const { default: communityService } = await import('../../../src/app/services/communityService.js');

// Mock del método getCommunityMemberIds
communityService.getCommunityMemberIds = jest.fn().mockResolvedValue(['member-1', 'member-2']);

describe('CommunityService Unit Tests', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('createCommunity', () => {
        const mockUser = {
            id: 'user-id',
            firstName: 'Company',
            lastName: 'Name',
            role: { key: 'empresa' }
        };
        const mockCommunity = { id: 'community-id', name: 'Test Community' };

        beforeEach(() => {
            mockDbManager.models.User.findByPk.mockResolvedValue(mockUser);
            mockDbManager.models.Community.create.mockResolvedValue(mockCommunity);
            mockUploadToS3.mockResolvedValue('https://s3.amazonaws.com/test.jpg');
        });

        it('should create community successfully', async () => {
            // Arrange
            const communityData = {
                name: 'Test Community',
                bio: 'Test bio',
                sector: 'Technology',
                avatarUrl: 'data:image/jpeg;base64,test',
                bannerUrl: 'data:image/jpeg;base64,test'
            };
            const userId = 'user-id';

            // Act
            const result = await communityService.createCommunity(communityData, userId);

            // Assert
            expect(mockDbManager.models.User.findByPk).toHaveBeenCalledWith(userId, expect.any(Object));
            expect(mockDbManager.models.Community.create).toHaveBeenCalledWith(expect.objectContaining({
                name: 'Test Community',
                creatorId: userId
            }));
            expect(mockFormatters.formatCommunityResponse).toHaveBeenCalledWith(mockCommunity, mockUser);
        });

        it('should throw error for invalid user role', async () => {
            // Arrange
            const invalidUser = { ...mockUser, role: { key: 'persona' } };
            mockDbManager.models.User.findByPk.mockResolvedValue(invalidUser);

            // Act & Assert
            await expect(communityService.createCommunity({}, 'user-id')).rejects.toThrow('Only companies and industrial parks can create communities');
        });

        it('should throw error for user not found', async () => {
            // Arrange
            mockDbManager.models.User.findByPk.mockResolvedValue(null);

            // Act & Assert
            await expect(communityService.createCommunity({}, 'user-id')).rejects.toThrow('User not found');
        });
    });

    describe('getCommunities', () => {
        const mockCommunities = [
            { id: 'community-1', name: 'Community 1', creatorId: 'creator-1', requests: [] }
        ];

        beforeEach(() => {
            mockDbManager.models.Community.findAndCountAll.mockResolvedValue({
                count: 1,
                rows: mockCommunities
            });
        });

        it('should get communities with pagination', async () => {
            // Arrange
            const options = { page: 1, limit: 10, sector: 'Technology', search: 'test' };

            // Act
            const result = await communityService.getCommunities(options);

            // Assert
            expect(mockDbManager.models.Community.findAndCountAll).toHaveBeenCalledWith(expect.objectContaining({
                limit: 10,
                offset: 0,
                order: [['created_at', 'DESC']]
            }));
            expect(result).toHaveProperty('data');
            expect(result).toHaveProperty('pagination');
        });

        it('should use default pagination values', async () => {
            // Act
            const result = await communityService.getCommunities({});

            // Assert
            expect(mockDbManager.models.Community.findAndCountAll).toHaveBeenCalledWith(expect.objectContaining({
                limit: 10,
                offset: 0
            }));
        });
    });

    describe('getCommunityById', () => {
        const mockCommunity = {
            id: 'community-id',
            name: 'Test Community',
            creator: { id: 'creator-id', firstName: 'Creator' }
        };

        it('should get community by id successfully', async () => {
            // Arrange
            mockDbManager.models.Community.findOne.mockResolvedValue(mockCommunity);

            // Act
            const result = await communityService.getCommunityById('community-id');

            // Assert
            expect(mockDbManager.models.Community.findOne).toHaveBeenCalledWith({
                where: { id: 'community-id', isActive: true },
                include: expect.any(Object)
            });
            expect(mockFormatters.formatCommunityResponse).toHaveBeenCalledWith(mockCommunity, mockCommunity.creator, expect.any(Number));
        });

        it('should throw error for community not found', async () => {
            // Arrange
            mockDbManager.models.Community.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(communityService.getCommunityById('nonexistent-id')).rejects.toThrow('Community not found');
        });
    });

    describe('requestJoinCommunity', () => {
        const mockCommunity = { id: 'community-id', creatorId: 'creator-id', name: 'Test Community' };
        const mockUser = {
            id: 'user-id',
            firstName: 'John',
            lastName: 'Doe',
            role: { key: 'persona' }
        };
        const mockRequest = { id: 'request-id', communityId: 'community-id', userId: 'user-id' };

        beforeEach(() => {
            mockDbManager.models.Community.findByPk.mockResolvedValue(mockCommunity);
            mockDbManager.models.CommunityRequest.findOne.mockResolvedValue(null);
            mockDbManager.models.User.findByPk.mockResolvedValue(mockUser);
            mockDbManager.models.CommunityRequest.create.mockResolvedValue(mockRequest);
        });

        it('should create join request successfully', async () => {
            // Arrange
            const communityId = 'community-id';
            const userId = 'user-id';
            const message = 'I want to join';

            // Act
            const result = await communityService.requestJoinCommunity(communityId, userId, message);

            // Assert
            expect(mockDbManager.models.CommunityRequest.create).toHaveBeenCalledWith({
                communityId,
                userId,
                message
            });
            expect(mockFormatters.formatCommunityRequestResponse).toHaveBeenCalledWith(mockRequest, mockUser);
        });

        it('should throw error for community not found', async () => {
            // Arrange
            mockDbManager.models.Community.findByPk.mockResolvedValue(null);

            // Act & Assert
            await expect(communityService.requestJoinCommunity('nonexistent-id', 'user-id')).rejects.toThrow('Community not found');
        });

        it('should throw error for own community', async () => {
            // Arrange
            const ownCommunity = { ...mockCommunity, creatorId: 'user-id' };
            mockDbManager.models.Community.findByPk.mockResolvedValue(ownCommunity);

            // Act & Assert
            await expect(communityService.requestJoinCommunity('community-id', 'user-id')).rejects.toThrow('Cannot request to join your own community');
        });

        it('should throw error for existing request', async () => {
            // Arrange
            mockDbManager.models.CommunityRequest.findOne.mockResolvedValue({ 
                id: 'existing-request', 
                status: 'pending',
                isDeleted: false 
            });

            // Act & Assert
            await expect(communityService.requestJoinCommunity('community-id', 'user-id')).rejects.toThrow('You already have a pending request for this community');
        });
    });

    describe('handleJoinRequest', () => {
        const mockRequest = {
            id: 'request-id',
            status: 'pending',
            userId: 'user-id',
            community: { id: 'community-id', creatorId: 'creator-id' },
            user: { id: 'user-id', firstName: 'John' },
            update: jest.fn()
        };

        beforeEach(() => {
            mockDbManager.models.CommunityRequest.findByPk.mockResolvedValue(mockRequest);
            mockRequest.update.mockResolvedValue({ ...mockRequest, status: 'accepted' });
        });

        it('should handle join request successfully', async () => {
            // Arrange
            const requestId = 'request-id';
            const status = 'accepted';
            const userId = 'creator-id';

            // Act
            const result = await communityService.handleJoinRequest(requestId, status, userId);

            // Assert
            expect(mockDbManager.models.CommunityRequest.findByPk).toHaveBeenCalledWith(requestId, expect.any(Object));
            expect(mockRequest.update).toHaveBeenCalledWith({ status: 'accepted' });
        });

        it('should throw error for request not found', async () => {
            // Arrange
            mockDbManager.models.CommunityRequest.findByPk.mockResolvedValue(null);

            // Act & Assert
            await expect(communityService.handleJoinRequest('nonexistent-id', 'accepted', 'user-id')).rejects.toThrow('Request not found');
        });

        it('should throw error for already processed request', async () => {
            // Arrange
            const processedRequest = { ...mockRequest, status: 'accepted' };
            mockDbManager.models.CommunityRequest.findByPk.mockResolvedValue(processedRequest);

            // Act & Assert
            await expect(communityService.handleJoinRequest('request-id', 'accepted', 'creator-id')).rejects.toThrow('Request already processed');
        });
    });

    describe('getUserMembershipStatus', () => {
        const mockCommunity = { id: 'community-id', creatorId: 'creator-id' };

        beforeEach(() => {
            mockDbManager.models.Community.findByPk.mockResolvedValue(mockCommunity);
        });

        it('should return creator status for community creator', async () => {
            // Act
            const result = await communityService.getUserMembershipStatus('community-id', 'creator-id');

            // Assert
            expect(result).toEqual({
                status: 'creator',
                canLeave: false,
                canRequest: false
            });
        });

        it('should return member status for approved member', async () => {
            // Arrange
            const mockRequest = { id: 'request-id', status: 'approved' };
            mockDbManager.models.CommunityRequest.findOne.mockResolvedValue(mockRequest);

            // Act
            const result = await communityService.getUserMembershipStatus('community-id', 'user-id');

            // Assert
            expect(result).toEqual({
                status: 'approved',
                canLeave: true,
                canRequest: false,
                requestId: 'request-id'
            });
        });

        it('should return none status for non-member', async () => {
            // Arrange
            mockDbManager.models.CommunityRequest.findOne.mockResolvedValue(null);

            // Act
            const result = await communityService.getUserMembershipStatus('community-id', 'user-id');

            // Assert
            expect(result).toEqual({
                status: 'none',
                canLeave: false,
                canRequest: true
            });
        });

        it('should throw error for community not found', async () => {
            // Arrange
            mockDbManager.models.Community.findByPk.mockResolvedValue(null);

            // Act & Assert
            await expect(communityService.getUserMembershipStatus('nonexistent-id', 'user-id')).rejects.toThrow('Community not found');
        });
    });

    describe('leaveCommunity', () => {
        const mockCommunity = { id: 'community-id', creatorId: 'creator-id' };
        const mockRequest = { destroy: jest.fn() };

        beforeEach(() => {
            mockDbManager.models.Community.findByPk.mockResolvedValue(mockCommunity);
            mockDbManager.models.CommunityRequest.findOne.mockResolvedValue(mockRequest);
            mockRequest.destroy.mockResolvedValue();
        });

        it('should leave community successfully', async () => {
            // Act
            const result = await communityService.leaveCommunity('community-id', 'user-id');

            // Assert
            expect(mockDbManager.models.CommunityRequest.findOne).toHaveBeenCalledWith({
                where: { communityId: 'community-id', userId: 'user-id', status: 'approved' }
            });
            expect(mockRequest.destroy).toHaveBeenCalled();
            expect(result).toEqual({ message: 'Left community successfully' });
        });

        it('should throw error for community not found', async () => {
            // Arrange
            mockDbManager.models.Community.findByPk.mockResolvedValue(null);

            // Act & Assert
            await expect(communityService.leaveCommunity('nonexistent-id', 'user-id')).rejects.toThrow('Community not found');
        });

        it('should throw error for creator trying to leave', async () => {
            // Act & Assert
            await expect(communityService.leaveCommunity('community-id', 'creator-id')).rejects.toThrow('Community creator cannot leave community');
        });

        it('should throw error for non-member', async () => {
            // Arrange
            mockDbManager.models.CommunityRequest.findOne.mockResolvedValue(null);

            // Act & Assert
            await expect(communityService.leaveCommunity('community-id', 'user-id')).rejects.toThrow('User is not a member of this community');
        });
    });

    describe('getCommunityStats', () => {
        const mockCommunity = { id: 'community-id', created_at: '2024-01-01' };

        beforeEach(() => {
            mockDbManager.models.Community.findByPk.mockResolvedValue(mockCommunity);
            mockDbManager.models.Post.count.mockResolvedValue(10);
            mockDbManager.models.CommunityRequest.count
                .mockResolvedValueOnce(15) // totalRequests
                .mockResolvedValueOnce(5)  // pendingRequests
                .mockResolvedValueOnce(10); // activeMembers
        });

        it('should get community stats successfully', async () => {
            // Act
            const result = await communityService.getCommunityStats('community-id');

            // Assert
            expect(result).toEqual({
                postsCount: 10,
                totalRequests: 15,
                pendingRequests: 5,
                activeMembers: 10,
                createdAt: '2024-01-01'
            });
        });

        it('should throw error for community not found', async () => {
            // Arrange
            mockDbManager.models.Community.findByPk.mockResolvedValue(null);

            // Act & Assert
            await expect(communityService.getCommunityStats('nonexistent-id')).rejects.toThrow('Community not found');
        });
    });

    describe('searchCommunities', () => {
        const mockCommunities = [
            { id: 'community-1', name: 'Test Community', creatorId: 'creator-1', requests: [] }
        ];

        beforeEach(() => {
            mockDbManager.models.Community.findAndCountAll.mockResolvedValue({
                count: 1,
                rows: mockCommunities
            });
        });

        it('should search communities successfully', async () => {
            // Arrange
            const query = 'test';
            const options = { page: 1, limit: 10 };

            // Act
            const result = await communityService.searchCommunities(query, options);

            // Assert
            expect(mockDbManager.models.Community.findAndCountAll).toHaveBeenCalled();
            expect(result).toHaveProperty('data');
            expect(result).toHaveProperty('pagination');
            expect(result.data[0]).toHaveProperty('membersCount', 1); // +1 por el creador
        });

        it('should handle empty query', async () => {
            // Act
            const result = await communityService.searchCommunities('', { page: 1, limit: 10 });

            // Assert
            expect(result).toHaveProperty('data');
            expect(result).toHaveProperty('pagination');
        });
    });
});