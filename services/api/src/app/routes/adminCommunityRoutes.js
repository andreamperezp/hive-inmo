import { Router } from 'express';
import adminCommunityController from '../controllers/adminCommunityController.js';
import { authenticateToken } from '../middlewares/auth.js';
import { validateUUIDParam, validatePagination } from '../validators/paramValidators.js';
import {
    validateCommunityAdminRole,
    validateCommunityMemberAction,
    validateCommunityPostModeration,
    validateCommunityPostSearch
} from '../validators/adminCommunityValidators.js';

const router = Router();

// Middleware obligatorio: autenticación requerida
router.use(authenticateToken);

// 👥 Gestión de Usuarios de Comunidad
router.get('/:communityId/members/search',
    validateUUIDParam('communityId'),
    validatePagination,
    adminCommunityController.searchCommunityMembers
);

router.put('/:communityId/members/:userId/block',
    validateUUIDParam('communityId'),
    validateUUIDParam('userId'),
    validateCommunityMemberAction,
    adminCommunityController.blockCommunityMember
);







// 🛡️ Gestión de Administradores
router.get('/:communityId/admins',
    validateUUIDParam('communityId'),
    adminCommunityController.getCommunityAdmins
);

router.patch('/:communityId/admins/:userId',
    validateUUIDParam('communityId'),
    validateUUIDParam('userId'),
    validateCommunityAdminRole,
    adminCommunityController.changeMemberRole
);

// 📝 Gestión de Posts
router.get('/:communityId/posts',
    validateUUIDParam('communityId'),
    validatePagination,
    adminCommunityController.getCommunityPosts
);

router.patch('/:communityId/posts/:postId',
    validateUUIDParam('communityId'),
    validateUUIDParam('postId'),
    validateCommunityPostModeration,
    adminCommunityController.moderateCommunityPost
);

router.get('/:communityId/posts/search',
    validateUUIDParam('communityId'),
    validatePagination,
    validateCommunityPostSearch,
    adminCommunityController.searchCommunityPosts
);



export default router;