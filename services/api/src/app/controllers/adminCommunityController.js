import adminCommunityService from '../services/adminCommunityService.js';
import { asyncHandler } from '../utils/errorHandler.js';

class AdminCommunityController {


    /**
     * GET /communities/admin/:communityId/members/search - Buscar miembros
     */
    searchCommunityMembers = asyncHandler(async (req, res) => {
        const result = await adminCommunityService.searchCommunityMembers(
            req.params.communityId,
            req.user.userId,
            req.query
        );
        res.status(200).json(result);
    });

    /**
     * PUT /admin/communities/:communityId/members/:userId/block - Bloquear/Desbloquear miembro
     */
    blockCommunityMember = asyncHandler(async (req, res) => {
        const result = await adminCommunityService.toggleBlockCommunityMember(
            req.params.communityId,
            req.params.userId,
            req.user.userId,
            req.body
        );
        res.status(200).json(result);
    });







    /**
     * GET /admin/communities/:communityId/admins - Ver administradores
     */
    getCommunityAdmins = asyncHandler(async (req, res) => {
        const result = await adminCommunityService.getCommunityAdmins(
            req.params.communityId,
            req.user.userId
        );
        res.status(200).json(result);
    });

    /**
     * PATCH /admin/communities/:communityId/admins/:userId - Cambiar rol member/admin
     */
    changeMemberRole = asyncHandler(async (req, res) => {
        const result = await adminCommunityService.changeMemberRole(
            req.params.communityId,
            req.params.userId,
            req.user.userId,
            req.body.role
        );
        res.status(200).json(result);
    });

    /**
     * GET /admin/communities/:communityId/posts - Listar posts de comunidad
     */
    getCommunityPosts = asyncHandler(async (req, res) => {
        const result = await adminCommunityService.getCommunityPosts(
            req.params.communityId,
            req.user.userId,
            req.query
        );
        res.status(200).json(result);
    });

    /**
     * PATCH /admin/communities/:communityId/posts/:postId - Moderar post
     */
    moderateCommunityPost = asyncHandler(async (req, res) => {
        const result = await adminCommunityService.moderateCommunityPost(
            req.params.communityId,
            req.params.postId,
            req.user.userId,
            req.body
        );
        res.status(200).json(result);
    });

    /**
     * GET /admin/communities/:communityId/posts/search - Buscar posts
     */
    searchCommunityPosts = asyncHandler(async (req, res) => {
        const result = await adminCommunityService.searchCommunityPosts(
            req.params.communityId,
            req.user.userId,
            req.query
        );
        res.status(200).json(result);
    });


}

export default new AdminCommunityController();