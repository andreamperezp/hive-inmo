import { Router } from 'express';
import communityController from '../controllers/communityController.js';
import { authenticateToken, optionalAuth, requireApproved } from '../middlewares/auth.js';
import { uploadExcelMiddleware } from '../middlewares/uploadExcel.js';
import { validateBulkImport } from '../validators/bulkImportValidators.js';
import {
    validateCreateCommunity,
    validateUpdateCommunity,
    validateGetCommunities,
    validateGetCommunity,
    validateSearchCommunities,
    validateJoinRequest,
    validateHandleJoinRequest,
    validateCreateInvitation,
    validateCommunityAvatarUpload,
    validateCommunityBannerUpload,
    validateSearchUsersToInvite,
    validateRemoveMember,
    validateGetSentInvitations,
    validateGetReceivedRequests
} from '../validators/communityValidators.js';

const router = Router();

// Create community (requires authentication)
router.post('/',
    authenticateToken, requireApproved,
    validateCreateCommunity,
    communityController.createCommunity
);

// Get all communities (public)
router.get('/',
    validateGetCommunities,
    communityController.getCommunities
);

// Get user's community memberships (requires authentication)
router.get('/my-memberships',
    authenticateToken,
    validateGetCommunities,
    communityController.getUserCommunityMemberships
);

// Search communities (public)
router.get('/search',
    optionalAuth,
    validateSearchCommunities,
    communityController.searchCommunities
);

// Download bulk import template (requires authentication)
router.get('/bulk-import/template',
    authenticateToken,
    communityController.getImportTemplate
);

// Get community by ID (public)
router.get('/:id',
    validateGetCommunity,
    communityController.getCommunity
);

// Update community (requires authentication - creator only)
router.patch('/:id',
    authenticateToken,
    validateGetCommunity,
    validateUpdateCommunity,
    communityController.updateCommunity
);

// Change community avatar (requires authentication - creator only)
router.put('/:id/avatar',
    authenticateToken,
    validateGetCommunity,
    validateCommunityAvatarUpload,
    communityController.changeCommunityAvatar
);

// Change community banner (requires authentication - creator only)
router.put('/:id/banner',
    authenticateToken,
    validateGetCommunity,
    validateCommunityBannerUpload,
    communityController.changeCommunityBanner
);

// Get community statistics (public)
router.get('/:id/stats',
    validateGetCommunity,
    communityController.getCommunityStats
);

// Get community posts (public)
router.get('/:id/posts',
    optionalAuth,
    validateGetCommunity,
    communityController.getCommunityPosts
);

// Get community members (public)
router.get('/:id/members',
    validateGetCommunity,
    communityController.getCommunityMembers
);

// Get community admins (requires authentication - creator or admin only)
router.get('/:id/admins',
    authenticateToken,
    validateGetCommunity,
    communityController.getCommunityAdmins
);

// Change user role in community (requires authentication - creator only)
router.patch('/:id/admins/:userId',
    authenticateToken,
    validateGetCommunity,
    communityController.changeUserRole
);

// Get user membership status in community (requires authentication)
router.get('/:id/membership-status',
    authenticateToken,
    validateGetCommunity,
    communityController.getMembershipStatus
);

// Search users to invite to community (requires authentication - creator only)
router.get('/:id/search-users',
    authenticateToken,
    validateGetCommunity,
    validateSearchUsersToInvite,
    communityController.searchUsersToInvite
);

// Leave community (requires authentication)
router.delete('/:id/members/me',
    authenticateToken,
    validateGetCommunity,
    communityController.leaveCommunity
);

// Remove member from community (requires authentication - creator only)
router.delete('/:id/members/:userId',
    authenticateToken,
    validateGetCommunity,
    validateRemoveMember,
    communityController.removeMember
);

// Request to join community (requires authentication)
router.post('/:id/request',
    authenticateToken, requireApproved,
    validateGetCommunity,
    validateJoinRequest,
    communityController.requestJoinCommunity
);

// Get all my communities' join requests (requires authentication - creator only)
router.get('/requests/received',
    authenticateToken,
    validateGetReceivedRequests,
    communityController.getAllMyCommunitiesRequests
);

// Handle join request (requires authentication - creator only)
router.put('/requests/:requestId',
    authenticateToken,
    validateHandleJoinRequest,
    communityController.handleJoinRequest
);

// Create invitation (requires authentication - creator only)
router.post('/:id/invite/:userId',
    authenticateToken,
    validateGetCommunity,
    validateCreateInvitation,
    communityController.createInvitation
);

// Bulk import users from Excel (requires authentication - creator or admin only)
router.post('/:id/bulk-import',
    authenticateToken,
    validateGetCommunity,
    uploadExcelMiddleware,
    validateBulkImport,
    communityController.bulkImportUsers
);

// Get my pending invitations (requires authentication)
router.get('/invitations/pending',
    authenticateToken,
    validateGetCommunities,
    communityController.getMyPendingInvitations
);

// Get invitations I sent (requires authentication - creator only)
router.get('/invitations/sent',
    authenticateToken,
    validateGetSentInvitations,
    communityController.getMySentInvitations
);

// Get my sent join requests (requires authentication)
router.get('/requests/sent',
    authenticateToken,
    validateGetCommunities,
    communityController.getMySentRequests
);

// Cancel my join request (requires authentication)
router.delete('/requests/:requestId',
    authenticateToken,
    communityController.cancelMyJoinRequest
);

// Accept invitation by token (from email)
router.post('/invitations/:token/accept',
    authenticateToken, requireApproved,
    communityController.acceptInvitation
);

// Accept invitation by ID (from app)
router.put('/invitations/:invitationId/accept',
    authenticateToken, requireApproved,
    communityController.acceptInvitationById
);

// Reject invitation by token (from email)
router.post('/invitations/:token/reject',
    authenticateToken,
    communityController.rejectInvitation
);

// Reject invitation by ID (from app)
router.delete('/invitations/:invitationId/reject',
    authenticateToken,
    communityController.rejectInvitationById
);



// Cancel invitation (requires authentication - creator only)
router.delete('/invitations/:invitationId',
    authenticateToken,
    communityController.cancelInvitation
);

// Delete community (requires authentication - creator only)
router.delete('/:id',
    authenticateToken,
    validateGetCommunity,
    communityController.deleteCommunity
);

export default router;