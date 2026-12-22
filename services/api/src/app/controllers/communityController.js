import communityService from '../services/communityService.js';
import bulkUserImportService from '../services/bulkUserImportService.js';
import { asyncHandler } from '../utils/errorHandler.js';

class CommunityController {
    /**
     * POST /communities - Create a new community
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    createCommunity = asyncHandler(async (req, res) => {
        const community = await communityService.createCommunity(req.body, req.user.userId);
        res.status(201).json(community);
    });

    /**
     * GET /communities - Get all communities with pagination
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    getCommunities = asyncHandler(async (req, res) => {
        const result = await communityService.getCommunities(req.query);
        res.status(200).json(result);
    });

    /**
     * GET /communities/:id - Get community by ID
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    getCommunity = asyncHandler(async (req, res) => {
        const community = await communityService.getCommunityById(req.params.id);
        res.status(200).json(community);
    });

    /**
     * GET /communities/search - Search communities
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    searchCommunities = asyncHandler(async (req, res) => {
        const { q: query, page, limit } = req.query;
        const userId = req.user ? req.user.userId : null;
        const result = await communityService.searchCommunities(query, { page, limit, userId });
        res.status(200).json(result);
    });

    /**
     * GET /communities/:id/stats - Get community statistics
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    getCommunityStats = asyncHandler(async (req, res) => {
        const stats = await communityService.getCommunityStats(req.params.id);
        res.status(200).json(stats);
    });

    /**
     * POST /communities/:id/join - Request to join community
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    requestJoinCommunity = asyncHandler(async (req, res) => {
        const request = await communityService.requestJoinCommunity(
            req.params.id,
            req.user.userId,
            req.body.message
        );
        res.status(201).json(request);
    });

    /**
     * GET /communities/:id/requests - Get community join requests
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    getCommunityRequests = asyncHandler(async (req, res) => {
        const result = await communityService.getCommunityRequests(
            req.params.id,
            req.user.userId,
            req.query
        );
        res.status(200).json(result);
    });

    /**
     * PUT /communities/requests/:requestId - Handle join request (approve/reject)
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    handleJoinRequest = asyncHandler(async (req, res) => {
        const request = await communityService.handleJoinRequest(
            req.params.requestId,
            req.body.status,
            req.user.userId,
            req.query.communityId
        );

        res.status(200).json(request);
    });

    /**
     * POST /communities/:id/invite/:userId - Create invitation
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    createInvitation = asyncHandler(async (req, res) => {
        const invitation = await communityService.createInvitation(
            req.params.id,
            req.user.userId,
            req.params.userId
        );

        res.status(201).json(invitation);
    });

    /**
     * POST /communities/invitations/:token/accept - Accept invitation by token (from email)
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    acceptInvitation = asyncHandler(async (req, res) => {
        const result = await communityService.acceptInvitation(req.params.token, req.user.userId);
        res.status(200).json(result);
    });

    /**
     * POST /communities/invitations/:invitationId/accept-by-id - Accept invitation by ID (from app)
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    acceptInvitationById = asyncHandler(async (req, res) => {
        const result = await communityService.acceptInvitationById(req.params.invitationId, req.user.userId);
        res.status(200).json(result);
    });

    /**
     * POST /communities/invitations/:token/reject - Reject invitation by token (from email)
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    rejectInvitation = asyncHandler(async (req, res) => {
        const result = await communityService.rejectInvitation(req.params.token, req.user.userId);
        res.status(200).json(result);
    });

    /**
     * POST /communities/invitations/:invitationId/reject-by-id - Reject invitation by ID (from app)
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    rejectInvitationById = asyncHandler(async (req, res) => {
        const result = await communityService.rejectInvitationById(req.params.invitationId, req.user.userId);
        res.status(200).json(result);
    });

    /**
     * DELETE /communities/invitations/:invitationId - Cancel invitation
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    cancelInvitation = asyncHandler(async (req, res) => {
        const result = await communityService.cancelInvitation(req.params.invitationId, req.user.userId);
        res.status(200).json(result);
    });

    /**
     * GET /communities/my-memberships - Get user's community memberships
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    getUserCommunityMemberships = asyncHandler(async (req, res) => {
        const result = await communityService.getUserCommunityMemberships(req.user.userId, req.query);
        res.status(200).json(result);
    });

    /**
     * GET /communities/my-invitations - Get my pending invitations
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    getMyPendingInvitations = asyncHandler(async (req, res) => {
        const result = await communityService.getMyPendingInvitations(req.user.userId, req.query);
        res.status(200).json(result);
    });

    /**
     * GET /communities/my-sent-invitations - Get invitations I sent
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    getMySentInvitations = asyncHandler(async (req, res) => {
        const result = await communityService.getMySentInvitations(req.user.userId, req.query);
        res.status(200).json(result);
    });

    /**
     * DELETE /communities/:id - Delete community
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    deleteCommunity = asyncHandler(async (req, res) => {
        const result = await communityService.deleteCommunity(req.params.id, req.user.userId);
        res.status(200).json(result);
    });

    /**
     * PATCH /communities/:id - Update community
     * @param {import('express').Request} req
     * @param {import('express').Response} res
     */
    updateCommunity = asyncHandler(async (req, res) => {
        const community = await communityService.updateCommunity(
            req.params.id,
            req.body,
            req.user.userId
        );
        res.status(200).json(community);
    });

    /**
     * PATCH /communities/:id/avatar - Change community avatar
     * @param {import('express').Request} req
     * @param {import('express').Response} res
     */
    changeCommunityAvatar = asyncHandler(async (req, res) => {
        const result = await communityService.changeCommunityAvatar(
            req.params.id,
            req.body.avatarFile,
            req.user.userId
        );
        res.status(200).json(result);
    });

    /**
     * PATCH /communities/:id/banner - Change community banner
     * @param {import('express').Request} req
     * @param {import('express').Response} res
     */
    changeCommunityBanner = asyncHandler(async (req, res) => {
        const result = await communityService.changeCommunityBanner(
            req.params.id,
            req.body.bannerFile,
            req.user.userId
        );
        res.status(200).json(result);
    });

    /**
     * GET /communities/:id/posts - Get community posts
     * @param {import('express').Request} req
     * @param {import('express').Response} res
     */
    getCommunityPosts = asyncHandler(async (req, res) => {
        const { page = 1, limit = 10 } = req.query;
        const currentUserId = req.user ? req.user.userId : null;

        const postService = (await import('../services/postService.js')).default;
        const result = await postService.getCommunityPosts(
            req.params.id,
            parseInt(page),
            parseInt(limit),
            currentUserId
        );

        res.status(200).json(result);
    });

    /**
     * GET /communities/:id/search-users - Search users to invite to community
     * @param {import('express').Request} req
     * @param {import('express').Response} res
     */
    searchUsersToInvite = asyncHandler(async (req, res) => {
        const result = await communityService.searchUsersToInvite(req.params.id, req.query, req.user.userId);
        res.status(200).json(result);
    });

    /**
     * DELETE /communities/:id/leave - Leave community
     * @param {import('express').Request} req
     * @param {import('express').Response} res
     */
    leaveCommunity = asyncHandler(async (req, res) => {
        const result = await communityService.leaveCommunity(req.params.id, req.user.userId);
        res.status(200).json(result);
    });

    /**
     * GET /communities/:id/membership-status - Get user membership status in community
     * @param {import('express').Request} req
     * @param {import('express').Response} res
     */
    getMembershipStatus = asyncHandler(async (req, res) => {
        const status = await communityService.getUserMembershipStatus(
            req.params.id,
            req.user.userId
        );
        res.status(200).json(status);
    });

    /**
     * DELETE /communities/:id/members/:userId - Remove member from community
     * @param {import('express').Request} req
     * @param {import('express').Response} res
     */
    removeMember = asyncHandler(async (req, res) => {
        const result = await communityService.removeMember(
            req.params.id,
            req.params.userId,
            req.user.userId
        );
        res.status(200).json(result);
    });

    /**
     * GET /communities/my-requests - Get my sent join requests
     * @param {import('express').Request} req
     * @param {import('express').Response} res
     */
    getMySentRequests = asyncHandler(async (req, res) => {
        const result = await communityService.getMySentRequests(req.user.userId, req.query);
        res.status(200).json(result);
    });

    /**
     * GET /communities/requests/received - Get all requests from all my communities or specific community
     * @param {import('express').Request} req
     * @param {import('express').Response} res
     */
    getAllMyCommunitiesRequests = asyncHandler(async (req, res) => {
        const result = await communityService.getAllMyCommunitiesRequests(req.user.userId, req.query);
        res.status(200).json(result);
    });

    /**
     * GET /communities/:id/members - Get community members
     * @param {import('express').Request} req
     * @param {import('express').Response} res
     */
    getCommunityMembers = asyncHandler(async (req, res) => {
        const result = await communityService.getCommunityMembers(req.params.id, req.query);
        res.status(200).json(result);
    });

    /**
     * PATCH /communities/:id/members/:userId/role - Change user role in community
     * @param {import('express').Request} req
     * @param {import('express').Response} res
     */
    changeUserRole = asyncHandler(async (req, res) => {
        const result = await communityService.changeUserRole(
            req.params.id,
            req.params.userId,
            req.body.role,
            req.user.userId
        );
        res.status(200).json(result);
    });

    /**
     * GET /communities/:id/admins - Get community admins
     * @param {import('express').Request} req
     * @param {import('express').Response} res
     */
    getCommunityAdmins = asyncHandler(async (req, res) => {
        const result = await communityService.getCommunityAdmins(req.params.id, req.user.userId);
        res.status(200).json(result);
    });

    /**
     * DELETE /communities/requests/:requestId - Cancel my join request
     * @param {import('express').Request} req
     * @param {import('express').Response} res
     */
    cancelMyJoinRequest = asyncHandler(async (req, res) => {
        const result = await communityService.cancelMyJoinRequest(req.params.requestId, req.user.userId);
        res.status(200).json(result);
    });

    /**
     * POST /communities/:id/bulk-import - Bulk import users from Excel file
     * @param {import('express').Request} req
     * @param {import('express').Response} res
     */
    bulkImportUsers = asyncHandler(async (req, res) => {
        if (!req.file) {
            throw new Error('No se ha proporcionado ningún archivo Excel');
        }

        const result = await bulkUserImportService.processExcelFile(
            req.file.buffer,
            req.params.id,
            req.user.userId
        );

        res.status(200).json(result);
    });

    /**
     * GET /communities/bulk-import/template - Download bulk import Excel template
     * @param {import('express').Request} req
     * @param {import('express').Response} res
     */
    getImportTemplate = asyncHandler(async (req, res) => {
        const buffer = bulkUserImportService.getTemplate();

        res.setHeader(
            'Content-Type',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
        res.setHeader(
            'Content-Disposition',
            'attachment; filename=plantilla_importacion_hive.xlsx'
        );

        res.send(buffer);
    });
}

export default new CommunityController();