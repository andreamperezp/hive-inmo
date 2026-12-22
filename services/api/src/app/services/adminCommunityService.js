import dbManager from '../../database/manager.js';
import { formatContactUserResponse } from '../utils/responseFormatter.js';
import { Op } from 'sequelize';

const getModels = () => {
    const { Community, CommunityAdmin, CommunityMember, CommunityRequest, User, Post, Role, BusinessProfile } = dbManager.models;
    return { Community, CommunityAdmin, CommunityMember, CommunityRequest, User, Post, Role, BusinessProfile };
};

class AdminCommunityService {
    /**
     * Verificar si el usuario es creador o admin de la comunidad
     */
    async _validateCommunityAccess(communityId, userId) {
        const { Community, CommunityAdmin } = getModels();

        const community = await Community.findByPk(communityId);
        if (!community) {
            throw new Error('Community not found');
        }

        if (community.creatorId === userId) {
            return { community, isCreator: true, isAdmin: true };
        }

        const membership = await CommunityAdmin.findOne({
            where: {
                communityId,
                userId,
                isActive: true
            }
        });

        if (!membership) {
            throw new Error('Only community creator or admins can perform this action');
        }

        return { community, isCreator: false, isAdmin: true };
    }



    /**
     * PUT /admin/communities/:communityId/members/:userId/block - Bloquear/Desbloquear miembro
     */
    async toggleBlockCommunityMember(communityId, targetUserId, adminUserId, data = {}) {
        const { action, reason } = data;

        if (!action || !['block', 'unblock'].includes(action)) {
            throw new Error('Action must be "block" or "unblock"');
        }

        if (action === 'block') {
            const result = await this._blockMember(communityId, targetUserId, adminUserId, reason);

            if (result.action === 'blocked') {
                try {
                    const notificationService = (await import('./notificationService.js')).default;
                    const [community, adminUser] = await Promise.all([
                        getModels().Community.findByPk(communityId, { attributes: ['name'] }),
                        getModels().User.findByPk(adminUserId, { attributes: ['firstName', 'lastName'] })
                    ]);

                    const adminName = adminUser ? `${adminUser.firstName} ${adminUser.lastName}`.trim() : 'Administrador';

                    await notificationService.communityMemberBlocked(
                        targetUserId,
                        adminName,
                        adminUserId,
                        communityId,
                        community?.name || 'Comunidad',
                        reason || 'Sin razón especificada'
                    );
                } catch (error) {
                    console.error('Error sending block notification:', error);
                }
            }

            return result;
        } else {
            return this._unblockMember(communityId, targetUserId, adminUserId);
        }
    }

    async _blockMember(communityId, targetUserId, adminUserId, reason) {
        const { CommunityAdmin, CommunityMember, CommunityRequest, User } = getModels();
        const { community, isCreator } = await this._validateCommunityAccess(communityId, adminUserId);

        if (targetUserId === community.creatorId) {
            throw new Error('Cannot block community creator');
        }

        if (targetUserId === adminUserId) {
            throw new Error('Cannot block yourself');
        }

        const targetUser = await User.findByPk(targetUserId);
        if (!targetUser) {
            throw new Error('User not found');
        }

        const memberRequest = await CommunityRequest.findOne({
            where: { communityId, userId: targetUserId, status: 'approved' }
        });

        if (!memberRequest && targetUserId !== community.creatorId) {
            throw new Error('User is not a member of this community');
        }

        let communityMember = await CommunityMember.findOne({
            where: { communityId, userId: targetUserId }
        });

        if (communityMember) {
            if (communityMember.status === 'blocked') {
                return {
                    message: 'User is already blocked',
                    userId: targetUserId,
                    action: 'already_blocked'
                };
            }

            if (communityMember.role === 'admin' && !isCreator) {
                throw new Error('Only community creator can block administrators');
            }

            const updateData = {
                status: 'blocked',
                blockedAt: new Date(),
                blockReason: reason || null
            };

            if (communityMember.role === 'admin') {
                updateData.role = 'member';
            }

            await communityMember.update(updateData);

            return {
                message: `${communityMember.role === 'admin' ? 'Administrator' : 'Member'} blocked successfully`,
                userId: targetUserId,
                action: 'blocked'
            };
        } else {
            const isAdmin = await CommunityAdmin.findOne({
                where: { communityId, userId: targetUserId, status: 'accepted' }
            });

            const role = targetUserId === community.creatorId ? 'creator' :
                isAdmin ? 'admin' : 'member';

            if (role === 'admin' && !isCreator) {
                throw new Error('Only community creator can block administrators');
            }

            await CommunityMember.create({
                communityId,
                userId: targetUserId,
                role,
                status: 'blocked',
                joinedAt: memberRequest?.created_at || community.created_at,
                blockedAt: new Date(),
                blockReason: reason || null
            });

            return {
                message: `${role === 'admin' ? 'Administrator' : 'Member'} blocked successfully`,
                userId: targetUserId,
                action: 'blocked'
            };
        }
    }

    async _unblockMember(communityId, targetUserId, adminUserId) {
        const { CommunityMember } = getModels();
        await this._validateCommunityAccess(communityId, adminUserId);

        const blockedMember = await CommunityMember.findOne({
            where: {
                communityId,
                userId: targetUserId,
                status: 'blocked'
            }
        });

        if (!blockedMember) {
            return {
                message: 'User is not blocked in this community',
                userId: targetUserId,
                action: 'already_unblocked'
            };
        }

        await blockedMember.update({
            status: 'active',
            blockedAt: null,
            blockReason: null
        });

        return {
            message: 'Member unblocked successfully',
            userId: targetUserId,
            action: 'unblocked'
        };
    }



    /**
     * GET /communities/admin/:communityId/members/search - Buscar miembros
     */
    async searchCommunityMembers(communityId, userId, query) {
        const { User, CommunityAdmin, CommunityMember, CommunityRequest, Role, BusinessProfile, Community } = getModels();
        await this._validateCommunityAccess(communityId, userId);

        const { page = 1, limit = 10, search, status, role, industry } = query;
        const offset = (page - 1) * limit;

        let allMembers = await CommunityRequest.findAll({
            where: {
                communityId,
                status: 'approved'
            },
            include: [{
                model: User,
                as: 'user',
                required: true,
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation', 'email', 'phone', 'industry', 'company', 'roleId'],
                include: [
                    {
                        model: Role,
                        as: 'role',
                        attributes: ['key', 'name']
                    },
                    {
                        model: BusinessProfile,
                        as: 'businessProfile',
                        required: false,
                        attributes: ['representative']
                    }
                ]
            }],
            order: [['created_at', 'DESC']]
        });

        const adminRecords = await CommunityAdmin.findAll({
            where: { communityId },
            attributes: ['userId', 'isActive', 'blockedAt', 'blockReason']
        });

        const memberRecords = await CommunityMember.findAll({
            where: { communityId },
            attributes: ['userId', 'status', 'role', 'blockedAt', 'blockReason']
        });

        const adminMap = new Map();

        adminRecords.forEach(admin => {
            adminMap.set(admin.userId, {
                isActive: admin.isActive,
                blockedAt: admin.blockedAt,
                blockReason: admin.blockReason,
                source: 'admin'
            });
        });

        memberRecords.forEach(member => {
            const existing = adminMap.get(member.userId) || {};
            adminMap.set(member.userId, {
                ...existing,
                isActive: member.status === 'active',
                role: member.role,
                blockedAt: member.status === 'blocked' ? member.blockedAt : existing.blockedAt,
                blockReason: member.status === 'blocked' ? member.blockReason : existing.blockReason,
                source: existing.source || 'member'
            });
        });

        const community = await Community.findByPk(communityId, {
            attributes: ['creatorId', 'created_at']
        });

        const creatorInMembers = allMembers.find(member => member.userId === community.creatorId);
        if (!creatorInMembers && community.creatorId) {
            const creator = await User.findByPk(community.creatorId, {
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation', 'email', 'phone', 'industry', 'company', 'roleId'],
                include: [
                    {
                        model: Role,
                        as: 'role',
                        attributes: ['key', 'name']
                    },
                    {
                        model: BusinessProfile,
                        as: 'businessProfile',
                        required: false,
                        attributes: ['representative']
                    }
                ]
            });

            if (creator) {
                allMembers.unshift({
                    userId: creator.id,
                    user: creator,
                    created_at: community.created_at || new Date(),
                    isCreator: true
                });
            }
        }

        if (status) {
            allMembers = allMembers.filter(member => {
                const adminInfo = adminMap.get(member.userId);
                const isCreator = member.userId === community.creatorId;

                if (status === 'blocked') {
                    return adminInfo && !adminInfo.isActive && !isCreator;
                } else if (status === 'active') {
                    return isCreator || !adminInfo || adminInfo.isActive;
                }
                return true;
            });
        }

        if (search || role || industry) {
            allMembers = allMembers.filter(member => {
                const user = member.user;
                const plainUser = user.get ? user.get({ plain: true }) : user;
                const roleKey = plainUser.role?.key;

                if (search) {
                    const normalizedSearch = search.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

                    const firstName = (plainUser.firstName || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                    const lastName = (plainUser.lastName || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                    const email = (plainUser.email || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                    const company = (plainUser.company || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                    const representative = (plainUser.businessProfile?.representative || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

                    const fullName = `${firstName} ${lastName}`.trim();

                    const matchesSearch = firstName.includes(normalizedSearch) ||
                        lastName.includes(normalizedSearch) ||
                        email.includes(normalizedSearch) ||
                        fullName.includes(normalizedSearch) ||
                        company.includes(normalizedSearch) ||
                        representative.includes(normalizedSearch);

                    if (!matchesSearch) return false;
                }

                if (role) {
                    const roleMapping = {
                        'persona': 'persona',
                        'empresa': 'empresa',
                        'parque': 'parque_industrial'
                    };

                    const expectedRole = roleMapping[role] || role;
                    if (roleKey !== expectedRole) {
                        return false;
                    }
                }

                if (industry) {
                    const userIndustry = plainUser.industry || '';
                    const normalizedIndustry = industry.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                    const normalizedUserIndustry = userIndustry.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

                    if (!normalizedUserIndustry.includes(normalizedIndustry)) {
                        return false;
                    }
                }

                return true;
            });
        }

        const total = allMembers.length;
        const paginatedMembers = allMembers.slice(offset, offset + parseInt(limit));

        const members = paginatedMembers.map(member => {
            const adminInfo = adminMap.get(member.userId);
            const isCreator = member.userId === community.creatorId;

            const isBlocked = adminInfo && !adminInfo.isActive && !isCreator;

            let memberRole = 'member';
            if (isCreator) {
                memberRole = 'creator';
            } else if (adminInfo && adminInfo.isActive) {
                memberRole = adminInfo.role || 'member';
            }

            const userFormatted = formatContactUserResponse(member.user);
            const plainUser = member.user.get ? member.user.get({ plain: true }) : member.user;
            const roleKey = plainUser.role?.key;
            const isBusinessOrPark = roleKey === 'empresa' || roleKey === 'parque_industrial';

            if (isBusinessOrPark) {
                userFormatted.company = plainUser.firstName;
            }

            return {
                userId: member.userId,
                status: isBlocked ? 'blocked' : 'active',
                role: memberRole,
                joinedAt: member.created_at,
                blockedAt: isBlocked ? adminInfo.blockedAt : null,
                blockReason: isBlocked ? adminInfo.blockReason : null,
                user: userFormatted
            };
        });

        return {
            data: members,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: total,
                pages: Math.ceil(total / limit)
            }
        };
    }

    async isUserBlocked(communityId, userId) {
        const { CommunityAdmin } = getModels();

        const blockedRecord = await CommunityAdmin.findOne({
            where: {
                communityId,
                userId,
                isActive: false
            }
        });

        return !!blockedRecord;
    }

    /**
     * GET /admin/communities/:communityId/admins - Ver administradores
     */
    async getCommunityAdmins(communityId, userId) {
        const { Community, CommunityAdmin, User, Role, BusinessProfile } = getModels();
        await this._validateCommunityAccess(communityId, userId);

        const admins = await CommunityAdmin.findAll({
            where: {
                communityId,
                isActive: true
            },
            include: [{
                model: User,
                as: 'user',
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation', 'email', 'phone', 'industry', 'company', 'roleId'],
                include: [
                    {
                        model: Role,
                        as: 'role',
                        attributes: ['key', 'name']
                    },
                    {
                        model: BusinessProfile,
                        as: 'businessProfile',
                        required: false,
                        attributes: ['representative', 'industry']
                    }
                ]
            }],
            order: [['created_at', 'ASC']]
        });

        const community = await Community.findByPk(communityId, {
            include: [{
                model: User,
                as: 'creator',
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation', 'email', 'phone', 'industry', 'company', 'roleId'],
                include: [
                    {
                        model: Role,
                        as: 'role',
                        attributes: ['key', 'name']
                    },
                    {
                        model: BusinessProfile,
                        as: 'businessProfile',
                        required: false,
                        attributes: ['representative', 'industry']
                    }
                ]
            }]
        });

        const formatAdminUser = (user) => {
            const roleKey = user.role?.key || 'unknown';

            if (roleKey === 'persona') {
                return {
                    id: user.id,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    displayName: `${user.firstName} ${user.lastName}`.trim(),
                    avatarUrl: user.avatarUrl,
                    email: user.email,
                    phone: user.phone,
                    industry: user.industry,
                    company: user.company,
                    role: { key: roleKey }
                };
            } else {
                return {
                    id: user.id,
                    firstName: user.businessProfile?.representative || user.firstName,
                    lastName: null,
                    displayName: user.businessProfile?.representative || user.firstName || 'Sin nombre',
                    avatarUrl: user.avatarUrl,
                    email: user.email,
                    phone: user.phone,
                    industry: user.businessProfile?.industry || user.industry,
                    company: user.firstName,
                    role: { key: roleKey }
                };
            }
        };

        const memberRoles = await CommunityMember.findAll({
            where: {
                communityId,
                userId: { [Op.in]: admins.map(a => a.userId) }
            },
            attributes: ['userId', 'role']
        });

        const roleMap = memberRoles.reduce((acc, current) => {
            acc[current.userId] = current.role;
            return acc;
        }, {});

        const adminList = [
            {
                userId: community.creatorId,
                role: 'creator',
                joinedAt: community.created_at,
                user: formatAdminUser(community.creator)
            },
            ...admins.map(admin => ({
                userId: admin.userId,
                role: roleMap[admin.userId] || 'admin',
                joinedAt: admin.created_at,
                user: formatAdminUser(admin.user)
            }))
        ];

        return { data: adminList };
    }

    /**
     * PATCH /admin/communities/:communityId/admins/:userId - Cambiar rol
     */
    async changeMemberRole(communityId, targetUserId, adminUserId, newRole) {
        const { CommunityAdmin } = getModels();
        const { community, isCreator } = await this._validateCommunityAccess(communityId, adminUserId);

        if (!isCreator) {
            throw new Error('Only community creator can change member roles');
        }

        if (targetUserId === community.creatorId) {
            throw new Error('Cannot change creator role');
        }

        const validRoles = ['member', 'admin', 'moderator'];
        if (!validRoles.includes(newRole)) {
            throw new Error('Invalid role');
        }

        const { CommunityMember } = getModels();

        const [existingAdmin, communityMember] = await Promise.all([
            CommunityAdmin.findOne({
                where: { communityId, userId: targetUserId }
            }),
            CommunityMember.findOne({
                where: { communityId, userId: targetUserId }
            })
        ]);

        const currentRole = communityMember?.role || (existingAdmin?.isActive ? 'admin' : 'member');

        if (currentRole === newRole) {
            return {
                message: `User already has ${newRole} role`,
                userId: targetUserId,
                currentRole: newRole,
                action: 'no_change'
            };
        }

        if (newRole === 'admin' || newRole === 'moderator') {
            if (existingAdmin) {
                await existingAdmin.update({ isActive: true });
            } else {
                await CommunityAdmin.create({
                    communityId,
                    userId: targetUserId,
                    invitedBy: adminUserId,
                    status: 'accepted',
                    isActive: true
                });
            }
        } else {
            if (existingAdmin) {
                await existingAdmin.update({ isActive: false });
            }
        }

        if (communityMember) {
            await communityMember.update({ role: newRole });
        } else {
            await CommunityMember.create({
                communityId,
                userId: targetUserId,
                role: newRole,
                status: 'active',
                joinedAt: new Date()
            });
        }

        return {
            message: `Member role changed to ${newRole} successfully`,
            userId: targetUserId,
            previousRole: currentRole,
            newRole,
            action: 'changed'
        };
    }

    /**
     * GET /admin/communities/:communityId/posts - Listar posts con datos completos
     */
    async getCommunityPosts(communityId, userId, query) {
        const { Post, User, Role, BusinessProfile } = getModels();
        await this._validateCommunityAccess(communityId, userId);

        const { page = 1, limit = 10, status, search } = query;
        const offset = (page - 1) * limit;

        const whereClause = { communityId, isDeleted: false };

        if (status && ['approved', 'rejected'].includes(status)) {
            whereClause.approvalStatus = status;
        }

        let allPosts = await Post.findAll({
            where: whereClause,
            include: [{
                model: User,
                as: 'author',
                required: true,
                attributes: ['id', 'firstName', 'lastName', 'email', 'phone', 'industry', 'company', 'roleId'],
                include: [
                    {
                        model: Role,
                        as: 'role',
                        attributes: ['key', 'name']
                    },
                    {
                        model: BusinessProfile,
                        as: 'businessProfile',
                        required: false,
                        attributes: ['representative', 'industry']
                    }
                ]
            }],
            order: [['created_at', 'DESC']]
        });

        if (search) {
            const normalizedSearch = search.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

            allPosts = allPosts.filter(post => {
                const plainPost = post.get({ plain: true });
                const author = plainPost.author;
                const roleKey = author.role?.key;
                const isBusinessOrPark = roleKey === 'empresa' || roleKey === 'parque_industrial';

                let firstName, lastName;
                if (isBusinessOrPark && author.businessProfile) {
                    firstName = author.businessProfile.representative;
                    lastName = null;
                } else {
                    firstName = author.firstName;
                    lastName = author.lastName;
                }

                // Campos a buscar: contenido, nombre, apellido, email
                const content = (plainPost.content || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                const email = (author.email || '').toLowerCase();
                const normalizedFirstName = (firstName || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                const normalizedLastName = (lastName || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                const fullName = `${normalizedFirstName} ${normalizedLastName}`.trim();

                return content.includes(normalizedSearch) ||
                    email.includes(normalizedSearch) ||
                    normalizedFirstName.includes(normalizedSearch) ||
                    normalizedLastName.includes(normalizedSearch) ||
                    fullName.includes(normalizedSearch);
            });
        }

        const total = allPosts.length;
        const paginatedPosts = allPosts.slice(offset, offset + parseInt(limit));

        const formattedPosts = paginatedPosts.map(post => {
            const plainPost = post.get({ plain: true });
            const author = plainPost.author;
            const roleKey = author.role?.key;
            const isBusinessOrPark = roleKey === 'empresa' || roleKey === 'parque_industrial';

            let firstName, lastName, industry;
            if (isBusinessOrPark && author.businessProfile) {
                firstName = author.businessProfile.representative;
                lastName = null;
                industry = author.businessProfile.industry || author.industry;
            } else {
                firstName = author.firstName;
                lastName = author.lastName;
                industry = author.industry;
            }

            return {
                id: plainPost.id,
                content: plainPost.content,
                mediaUrl: plainPost.mediaUrl,
                visibility: plainPost.visibility,
                status: plainPost.approvalStatus === 'rejected' ? 'blocked' : 'approved',
                approvalStatus: plainPost.approvalStatus,
                isDeleted: plainPost.isDeleted,
                author: {
                    id: author.id,
                    firstName,
                    lastName,
                    email: author.email,
                    phone: author.phone,
                    industry,
                    company: isBusinessOrPark ? author.firstName : author.company,
                    role: {
                        key: roleKey,
                        name: author.role?.name
                    }
                },
                created_at: plainPost.created_at,
                updated_at: plainPost.updated_at
            };
        });

        return {
            data: formattedPosts,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: total,
                pages: Math.ceil(total / limit)
            }
        };
    }

    /**
     * PATCH /admin/communities/:communityId/posts/:postId - Moderar post de comunidad
     */
    async moderateCommunityPost(communityId, postId, userId, data) {
        const { Post, User } = getModels();
        await this._validateCommunityAccess(communityId, userId);

        const { status, reason } = data;

        const post = await Post.findOne({
            where: { id: postId, communityId },
            include: [{
                model: User,
                as: 'author',
                attributes: ['id', 'firstName', 'lastName', 'email']
            }]
        });

        if (!post) {
            throw new Error('Post not found in community');
        }

        const updateData = { approvalStatus: status };

        if (status === 'rejected') {
            updateData.visibility = 'private';
        } else if (status === 'approved') {
            updateData.visibility = 'public';
        }

        await post.update(updateData);

        if (status === 'rejected' && post.author) {
            try {
                const notificationService = (await import('./notificationService.js')).default;
                const adminUser = await User.findByPk(userId, {
                    attributes: ['firstName', 'lastName']
                });
                const adminName = adminUser ? `${adminUser.firstName} ${adminUser.lastName}`.trim() : 'Administrador';

                await notificationService.contentDeleted(
                    post.author.id,
                    adminName,
                    userId,
                    'post',
                    postId,
                    reason || 'Post rejected by community admin'
                );
            } catch (error) {
                console.error('Error sending rejection notification:', error);
            }
        }

        return {
            message: `Post ${status} successfully`,
            postId,
            status,
            visibility: updateData.visibility,
            reason
        };
    }





    /**
     * GET /admin/communities/:communityId/posts/search - Buscar posts
     */
    async searchCommunityPosts(communityId, userId, query) {
        const { Post, User, Role, BusinessProfile } = getModels();
        await this._validateCommunityAccess(communityId, userId);

        const { page = 1, limit = 10, status, dateFrom, dateTo, search } = query;
        const offset = (page - 1) * limit;

        let postWhere = { communityId, isDeleted: false };

        if (status && ['approved', 'rejected', 'pending'].includes(status)) {
            postWhere.approvalStatus = status;
        }

        if (dateFrom || dateTo) {
            postWhere.created_at = {};
            if (dateFrom) {
                postWhere.created_at[Op.gte] = new Date(dateFrom);
            }
            if (dateTo) {
                postWhere.created_at[Op.lte] = new Date(dateTo + ' 23:59:59');
            }
        }

        let allPosts = await Post.findAll({
            where: postWhere,
            include: [{
                model: User,
                as: 'author',
                required: true,
                attributes: ['id', 'firstName', 'lastName', 'email', 'avatarUrl', 'approvalStatus', 'occupation', 'phone', 'industry', 'company', 'roleId'],
                include: [
                    {
                        model: Role,
                        as: 'role',
                        attributes: ['key', 'name']
                    },
                    {
                        model: BusinessProfile,
                        as: 'businessProfile',
                        required: false,
                        attributes: ['representative', 'industry']
                    }
                ]
            }],
            order: [['created_at', 'DESC']]
        });

        if (search) {
            const normalizedSearch = search.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

            allPosts = allPosts.filter(post => {
                const plainPost = post.get({ plain: true });
                const author = plainPost.author;
                const roleKey = author.role?.key;
                const isBusinessOrPark = roleKey === 'empresa' || roleKey === 'parque_industrial';

                let firstName, lastName;
                if (isBusinessOrPark && author.businessProfile) {
                    firstName = author.businessProfile.representative;
                    lastName = null;
                } else {
                    firstName = author.firstName;
                    lastName = author.lastName;
                }

                const content = (plainPost.content || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                const email = (author.email || '').toLowerCase();
                const normalizedFirstName = (firstName || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                const normalizedLastName = (lastName || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                const fullName = `${normalizedFirstName} ${normalizedLastName}`.trim();

                return content.includes(normalizedSearch) ||
                    email.includes(normalizedSearch) ||
                    normalizedFirstName.includes(normalizedSearch) ||
                    normalizedLastName.includes(normalizedSearch) ||
                    fullName.includes(normalizedSearch);
            });
        }

        const total = allPosts.length;
        const paginatedPosts = allPosts.slice(offset, offset + parseInt(limit));

        const formattedPosts = paginatedPosts.map(post => {
            const plainPost = post.get({ plain: true });
            const author = plainPost.author;
            const roleKey = author.role?.key;
            const isBusinessOrPark = roleKey === 'empresa' || roleKey === 'parque_industrial';

            let firstName, lastName, industry;
            if (isBusinessOrPark && author.businessProfile) {
                firstName = author.businessProfile.representative;
                lastName = null;
                industry = author.businessProfile.industry || author.industry;
            } else {
                firstName = author.firstName;
                lastName = author.lastName;
                industry = author.industry;
            }

            return {
                id: plainPost.id,
                content: plainPost.content,
                mediaUrl: plainPost.mediaUrl,
                visibility: plainPost.visibility,
                approvalStatus: plainPost.approvalStatus || 'approved',
                isDeleted: plainPost.isDeleted,
                author: {
                    id: author.id,
                    firstName,
                    lastName,
                    email: author.email,
                    phone: author.phone,
                    industry,
                    company: isBusinessOrPark ? author.firstName : author.company,
                    avatarUrl: author.avatarUrl,
                    role: {
                        key: roleKey,
                        name: author.role?.name
                    }
                },
                created_at: plainPost.created_at,
                updated_at: plainPost.updated_at
            };
        });

        return {
            data: formattedPosts,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: total,
                pages: Math.ceil(total / limit)
            }
        };
    }
}

export default new AdminCommunityService();