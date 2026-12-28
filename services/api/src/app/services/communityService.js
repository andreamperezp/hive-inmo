import { Op } from 'sequelize';
import dbManager from '../../database/manager.js';
import { PAYMENTS_ENABLED, UNLIMITED_PLAN_KEY } from '../config/features.js';
import { formatCommunityResponse, formatCommunityRequestResponse } from '../utils/responseFormatter.js';
import crypto from 'crypto';
import emailService from './emailService.js';
import uploadToS3 from '../middlewares/uploadToS3.js';
import notificationService from './notificationService.js';

const { User, Role, Community, CommunityRequest, CommunityInvitation, CommunityAdmin, CommunityMember, Post, BusinessProfile, CommunityMembershipHistory } = dbManager.models;

// Solo las inmobiliarias (rol 'empresa') pueden tener comunidades privadas.
const PRIVATE_COMMUNITY_ROLE = 'empresa';
const PRIVATE_COMMUNITY_ERROR = 'Solo las inmobiliarias pueden crear comunidades privadas';

class CommunityService {
    /**
     * Crear nueva comunidad
     */
    async createCommunity(communityData, userId) {
        const user = await this._validateCommunityCreator(userId);
        if (communityData.visibility === 'private' && user.role?.key !== PRIVATE_COMMUNITY_ROLE) {
            throw new Error(PRIVATE_COMMUNITY_ERROR);
        }
        const [avatarUrl, bannerUrl] = await Promise.all([
            this._processFileUpload(communityData.avatarUrl, 'communities', `community-${userId}-avatar`),
            this._processFileUpload(communityData.bannerUrl, 'communities', `community-${userId}-banner`)
        ]);

        const community = await Community.create({
            ...communityData,
            avatarUrl,
            bannerUrl,
            creatorId: userId
        });

        await CommunityMember.create({
            communityId: community.id,
            userId,
            role: 'creator',
            status: 'active',
            joinedAt: community.created_at
        });

        return formatCommunityResponse(community, user);
    }

    /**
     * Obtener comunidades con paginación
     */
    async getCommunities({ page = 1, limit = 10, sector = null, search = null }) {
        const offset = (page - 1) * limit;
        const where = this._buildCommunityFilters(sector, search);

        const { count, rows } = await Community.findAndCountAll({
            where,
            include: [
                {
                    model: CommunityRequest,
                    as: 'requests',
                    where: { status: 'approved' },
                    attributes: ['id'],
                    required: false
                }
            ],
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['created_at', 'DESC']],
            distinct: true
        });

        const creatorIds = rows.map(c => c.creatorId);
        const creators = await User.unscoped().findAll({
            where: { id: creatorIds },
            attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'],
            include: [
                { model: Role, as: 'role', attributes: ['key', 'name'] },
                { model: BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
            ]
        });

        const creatorMap = creators.reduce((acc, creator) => {
            acc[creator.id] = creator;
            return acc;
        }, {});

        return {
            data: rows.map(community => {
                const creator = creatorMap[community.creatorId];
                const formattedCommunity = formatCommunityResponse(community, creator);
                return {
                    ...formattedCommunity,
                    membersCount: community.requests ? community.requests.length : 0
                };
            }),
            pagination: this._buildPagination(page, limit, count)
        };
    }

    /**
     * Obtener comunidad por ID
     */
    async getCommunityById(communityId) {
        const [community, participantsCount] = await Promise.all([
            Community.findOne({
                where: { id: communityId, isActive: true },
                include: [this._getCommunityInclude()]
            }),
            CommunityRequest.count({ where: { communityId, status: 'approved' } })
        ]);

        if (!community) {
            throw new Error('Community not found');
        }

        return formatCommunityResponse(community, community.creator, participantsCount + 1);
    }

    async updateCommunity(communityId, updateData, userId) {
        const community = await Community.findOne({
            where: { id: communityId, isActive: true },
            include: [this._getCommunityInclude()]
        });

        if (!community) {
            throw new Error('Community not found');
        }

        // Verificar permisos de admin
        await this._validateAdminPermissions(communityId, userId);

        const oldVisibility = community.visibility;

        // Solo las comunidades creadas por una inmobiliaria pueden pasar a privadas.
        if (updateData.visibility === 'private' && oldVisibility !== 'private') {
            const creator = await User.findByPk(community.creatorId, { include: [{ model: Role, as: 'role' }] });
            if (creator?.role?.key !== PRIVATE_COMMUNITY_ROLE) {
                throw new Error(PRIVATE_COMMUNITY_ERROR);
            }
        }

        const updatedCommunity = await community.update(updateData);

        if (updateData.visibility && updateData.visibility !== oldVisibility) {
            try {
                // Sincronizar visibilidad de posts
                await Post.update(
                    { visibility: updateData.visibility },
                    {
                        where: {
                            communityId,
                            isDeleted: false
                        },
                        validate: false
                    }
                );

                // Sincronizar visibilidad de shares de esos posts
                const communityPosts = await Post.findAll({
                    where: { communityId, isDeleted: false },
                    attributes: ['id']
                });

                if (communityPosts.length > 0) {
                    const postIds = communityPosts.map(p => p.id);
                    const { Share } = dbManager.models;
                    await Share.update(
                        { visibility: updateData.visibility === 'public' ? 'public' : 'private' },
                        {
                            where: {
                                postId: { [Op.in]: postIds },
                                isDeleted: false
                            },
                            validate: false
                        }
                    );
                }
            } catch (error) {
                console.error(`Error sincronizando visibilidad de posts/shares para comunidad ${communityId}:`, error.message);
            }
        }

        return formatCommunityResponse(updatedCommunity, updatedCommunity.creator);
    }

    /**
     * Cambiar avatar de comunidad
     */
    async changeCommunityAvatar(communityId, avatarFile, userId) {
        await this._validateAdminPermissions(communityId, userId);

        const base64Data = avatarFile.startsWith('data:') ? avatarFile.split(',')[1] : avatarFile;
        const avatarUrl = await uploadToS3('communities', base64Data, `community-${communityId}-avatar`);

        await Community.update({ avatarUrl }, { where: { id: communityId } });
        return { message: 'Community avatar updated successfully', avatarUrl };
    }

    /**
     * Cambiar banner de comunidad
     */
    async changeCommunityBanner(communityId, bannerFile, userId) {
        await this._validateAdminPermissions(communityId, userId);

        const base64Data = bannerFile.startsWith('data:') ? bannerFile.split(',')[1] : bannerFile;
        const bannerUrl = await uploadToS3('communities', base64Data, `community-${communityId}-banner`);

        await Community.update({ bannerUrl }, { where: { id: communityId } });
        return { message: 'Community banner updated successfully', bannerUrl };
    }

    /**
     * Buscar comunidades
     */
    async searchCommunities(query, { page = 1, limit = 10, userId = null } = {}) {
        const offset = (page - 1) * limit;

        let where = this._buildSearchFilters(query);

        if (userId) {
            const [createdCommunities, memberRequests] = await Promise.all([
                Community.findAll({ where: { creatorId: userId }, attributes: ['id'] }),
                CommunityRequest.findAll({ where: { userId, status: 'approved' }, attributes: ['communityId'] })
            ]);

            const excludeIds = [
                ...createdCommunities.map(c => c.id),
                ...memberRequests.map(r => r.communityId)
            ];

            if (excludeIds.length > 0) {
                where.id = { [Op.notIn]: excludeIds };
            }
        }

        const { count, rows } = await Community.findAndCountAll({
            where,
            include: [
                {
                    model: CommunityRequest,
                    as: 'requests',
                    where: { status: 'approved' },
                    attributes: ['id'],
                    required: false
                }
            ],
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['created_at', 'DESC']],
            distinct: true
        });

        const creatorIds = rows.map(c => c.creatorId);
        const creators = await User.unscoped().findAll({
            where: { id: creatorIds },
            attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'],
            include: [
                { model: Role, as: 'role', attributes: ['key', 'name'] },
                { model: BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
            ]
        });

        const creatorMap = creators.reduce((acc, creator) => {
            acc[creator.id] = creator;
            return acc;
        }, {});

        return {
            data: rows.map(community => {
                const creator = creatorMap[community.creatorId];
                const formatted = formatCommunityResponse(community, creator);
                return {
                    ...formatted,
                    membersCount: community.requests ? community.requests.length + 1 : 1
                };
            }),
            pagination: this._buildPagination(page, limit, count)
        };
    }

    /**
     * Obtener estadísticas de comunidad
     */
    async getCommunityStats(communityId) {
        const [community, postsCount, totalRequests, pendingRequests, activeMembers] = await Promise.all([
            Community.findByPk(communityId),
            Post.count({ where: { communityId, isDeleted: false } }),
            CommunityRequest.count({ where: { communityId } }),
            CommunityRequest.count({ where: { communityId, status: 'pending' } }),
            CommunityRequest.count({ where: { communityId, status: 'approved' } })
        ]);

        if (!community) {
            throw new Error('Community not found');
        }

        return {
            postsCount,
            totalRequests,
            pendingRequests,
            activeMembers,
            createdAt: community.created_at
        };
    }

    /**
     * Solicitar unirse a comunidad
     */
    async requestJoinCommunity(communityId, userId, message = null) {
        const [community, existingRequest, user, membershipHistory] = await Promise.all([
            Community.findByPk(communityId),
            CommunityRequest.findOne({ where: { communityId, userId } }),
            User.findByPk(userId, {
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation', 'bannerUrl'],
                include: [
                    { model: Role, as: 'role', attributes: ['key'] },
                    { model: BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
                ]
            }),
            CommunityMembershipHistory.findOne({
                where: { communityId, userId },
                order: [['exit_date', 'DESC']]
            })
        ]);

        if (!community) {
            throw new Error('Community not found');
        }
        if (community.creatorId === userId) {
            throw new Error('Cannot request to join your own community');
        }

        let request;

        if (existingRequest) {
            if (existingRequest.status === 'pending') {
                throw new Error('You already have a pending request for this community');
            }
            if (existingRequest.status === 'approved') {
                throw new Error('You are already a member of this community');
            }

            if (existingRequest.status === 'rejected') {
                request = await existingRequest.update({
                    status: 'pending',
                    message: message || existingRequest.message
                });
            }
        } else {
            request = await CommunityRequest.create({ communityId, userId, message });
        }

        try {
            const [creatorUser, admins] = await Promise.all([
                User.findByPk(community.creatorId, { attributes: ['email'] }),
                this._getCommunityAdmins(community.id)
            ]);

            const userName = this._buildUserDisplayName(user);
            const userRole = this._getRoleDisplayName(user.role.key);

            const notifications = [];

            if (creatorUser) {
                notifications.push(
                    emailService.sendCommunityJoinRequest(
                        creatorUser.email,
                        userName,
                        userRole,
                        community.name,
                        message
                    )
                );
            }

            const adminIds = [community.creatorId, ...admins.map(a => a.userId)];
            const uniqueAdminIds = [...new Set(adminIds)];

            uniqueAdminIds.forEach(adminId => {
                // Si hay historial, usar notificación con historial
                if (membershipHistory) {
                    let historyMessage = '';
                    if (membershipHistory.exitType === 'blocked') {
                        historyMessage = `Nota: Fue bloqueado y eliminado previamente por un administrador.`;
                    } else if (membershipHistory.exitType === 'removed') {
                        historyMessage = `Nota: Fue expulsado de la comunidad con anterioridad.`;
                    } else if (membershipHistory.exitType === 'voluntary') {
                        historyMessage = `Nota: Abandonó la comunidad voluntariamente con anterioridad.`;
                    }

                    notifications.push(
                        notificationService.communityJoinRequestWithHistory(
                            adminId,
                            userName,
                            userId,
                            community.id,
                            community.name,
                            historyMessage
                        )
                    );
                } else {
                    notifications.push(
                        notificationService.communityJoinRequest(
                            adminId,
                            userName,
                            userId,
                            community.id,
                            community.name
                        )
                    );
                }
            });

            await Promise.allSettled(notifications);
        } catch (error) {
            console.error('Error sending community join request notifications:', error);
        }

        return formatCommunityRequestResponse(request, user);
    }

    /**
     * Obtener solicitudes de comunidad
     */
    async getCommunityRequests(communityId, userId, { page = 1, limit = 10, status = null } = {}) {
        await this._validateAdminPermissions(communityId, userId);

        const offset = (page - 1) * limit;
        const where = { communityId };
        if (status) where.status = status;

        const { count, rows } = await CommunityRequest.findAndCountAll({
            where,
            include: [{
                model: User,
                as: 'user',
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'],
                include: [
                    { model: Role, as: 'role', attributes: ['key'] },
                    { model: BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
                ]
            }],
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['created_at', 'DESC']]
        });

        return {
            data: rows.map(request => formatCommunityRequestResponse(request, request.user)),
            pagination: this._buildPagination(page, limit, count)
        };
    }

    /**
     * Manejar solicitud de unión (aprobar/rechazar)
     */
    async handleJoinRequest(requestId, status, userId, communityId = null) {
        const request = await CommunityRequest.findByPk(requestId, {
            include: [
                {
                    model: Community,
                    as: 'community',
                    include: [{
                        model: User,
                        as: 'creator',
                        attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'],
                        include: [
                            { model: Role, as: 'role', attributes: ['key'] },
                            { model: BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
                        ]
                    }]
                },
                {
                    model: User,
                    as: 'user',
                    attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'],
                    include: [
                        { model: Role, as: 'role', attributes: ['key'] },
                        { model: BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
                    ]
                }
            ]
        });

        if (!request) {
            throw new Error('Request not found');
        }
        if (request.status !== 'pending') {
            throw new Error('Request already processed');
        }

        // Si se especifica communityId, validar que coincida
        if (communityId && request.community.id !== communityId) {
            throw new Error('Request does not belong to specified community');
        }

        // Verificar permisos de admin
        await this._validateAdminPermissions(request.community.id, userId);

        const updatedRequest = await request.update({ status });

        if (status === 'approved') {
            try {
                await CommunityMember.findOrCreate({
                    where: {
                        communityId: request.community.id,
                        userId: request.userId
                    },
                    defaults: {
                        role: 'member',
                        status: 'active',
                        joinedAt: updatedRequest.created_at
                    }
                });

                const [requesterUser, allMemberIds] = await Promise.all([
                    User.findByPk(request.userId, { attributes: ['email'] }),
                    this.getCommunityMemberIds(request.community.id)
                ]);

                if (requesterUser) {
                    const adminName = request.community.creator
                        ? this._buildUserDisplayName(request.community.creator)
                        : 'Administrador';
                    const newMemberName = this._buildUserDisplayName(request.user);

                    const notifications = [
                        emailService.sendCommunityRequestAccepted(
                            requesterUser.email,
                            request.community.name,
                            adminName,
                            allMemberIds.length
                        ),
                        notificationService.communityJoin(
                            request.userId,
                            adminName,
                            userId,
                            request.community.id,
                            request.community.name
                        )
                    ];

                    const membersToNotify = allMemberIds.filter(memberId => memberId !== request.userId && memberId !== userId);

                    await notificationService.notifyCommunityMembers(
                        membersToNotify,
                        request.userId,
                        newMemberName,
                        'community_member_join',
                        request.community.id,
                        request.community.name,
                        request.community.id
                    );

                    await Promise.allSettled(notifications);
                }
            } catch (error) {
                console.error('Error registering member or sending notifications:', error);
            }
        }

        return formatCommunityRequestResponse(updatedRequest, request.user);
    }

    /**
     * Crear invitación
     */
    async createInvitation(communityId, inviterId, inviteeUserId) {
        await this._validateAdminPermissions(communityId, inviterId);

        if (inviterId === inviteeUserId) {
            throw new Error('Cannot invite yourself');
        }

        const [community, inviteeUser, existingInvitation] = await Promise.all([
            Community.findByPk(communityId, { include: [this._getCommunityInclude()] }),
            User.findByPk(inviteeUserId, { attributes: ['id', 'email', 'firstName', 'lastName'] }),
            CommunityInvitation.findOne({
                where: {
                    communityId,
                    inviteeEmail: await this._getUserEmail(inviteeUserId),
                    status: 'pending',
                    expiresAt: { [Op.gt]: new Date() }
                }
            })
        ]);

        if (!inviteeUser) {
            throw new Error('User not found');
        }

        if (existingInvitation) {
            throw new Error('User already has a pending invitation');
        }

        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        const inviterName = this._buildInviterName(community.creator);

        const invitation = await CommunityInvitation.create({
            communityId,
            inviterId,
            inviteeEmail: inviteeUser.email,
            token,
            expiresAt
        });

        try {
            await Promise.allSettled([
                emailService.sendCommunityInvitation(
                    inviteeUser.email,
                    token,
                    community.name,
                    inviterName,
                    community.avatarUrl,
                    await this._getCommunityMembersCount(communityId)
                ),
                notificationService.communityInvite(
                    inviteeUserId,
                    inviterName,
                    inviterId,
                    communityId,
                    community.name
                )
            ]);
        } catch (error) {
            console.error('⚠️ Error enviando email/notificación de invitación:', error.message);
        }

        return invitation;
    }

    /**
     * Aceptar invitación por token (desde email)
     */
    async acceptInvitation(token, userId) {
        const invitation = await CommunityInvitation.findOne({
            where: { token, status: 'pending' },
            include: [{ model: Community, as: 'community' }]
        });

        if (!invitation) {
            throw new Error('Invalid or expired invitation');
        }
        if (invitation.expiresAt < new Date()) {
            await invitation.update({ status: 'expired' });
            throw new Error('Invitation has expired');
        }

        const existingRequest = await CommunityRequest.findOne({
            where: { communityId: invitation.communityId, userId }
        });

        if (existingRequest) {
            if (existingRequest.status !== 'approved') {
                await existingRequest.update({ status: 'approved' });
            }
        } else {
            await CommunityRequest.create({
                communityId: invitation.communityId,
                userId,
                status: 'approved',
                message: 'Joined via invitation'
            });
        }

        await CommunityMember.findOrCreate({
            where: {
                communityId: invitation.communityId,
                userId
            },
            defaults: {
                role: 'member',
                status: 'active',
                joinedAt: new Date()
            }
        });

        await invitation.update({ status: 'accepted' });

        try {
            const [newMember, allMemberIds] = await Promise.all([
                User.findByPk(userId, {
                    attributes: ['id', 'firstName', 'lastName'],
                    include: [
                        { model: Role, as: 'role', attributes: ['key'] },
                        { model: BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
                    ]
                }),
                this.getCommunityMemberIds(invitation.communityId)
            ]);

            const newMemberName = this._buildUserDisplayName(newMember);

            await notificationService.notifyCommunityMembers(
                allMemberIds.filter(memberId => memberId !== userId),
                userId,
                newMemberName,
                'community_member_join',
                invitation.communityId,
                invitation.community.name,
                invitation.communityId
            );
        } catch (error) {
            console.error('Error sending community member join notifications:', error);
        }

        return {
            message: 'Invitation accepted successfully',
            community: invitation.community
        };
    }

    /**
     * Aceptar invitación por ID (desde app)
     */
    async acceptInvitationById(invitationId, userId) {
        const userEmail = await this._getUserEmail(userId);
        const invitation = await CommunityInvitation.findOne({
            where: {
                id: invitationId,
                inviteeEmail: userEmail,
                status: 'pending'
            },
            include: [{ model: Community, as: 'community' }]
        });

        if (!invitation) {
            throw new Error('Invitation not found or unauthorized');
        }
        if (invitation.expiresAt < new Date()) {
            await invitation.update({ status: 'expired' });
            throw new Error('Invitation has expired');
        }

        const existingRequest = await CommunityRequest.findOne({
            where: { communityId: invitation.communityId, userId }
        });

        if (existingRequest) {
            if (existingRequest.status !== 'approved') {
                await existingRequest.update({ status: 'approved' });
            }
        } else {
            await CommunityRequest.create({
                communityId: invitation.communityId,
                userId,
                status: 'approved',
                message: 'Joined via invitation'
            });
        }

        await CommunityMember.findOrCreate({
            where: {
                communityId: invitation.communityId,
                userId
            },
            defaults: {
                role: 'member',
                status: 'active',
                joinedAt: new Date()
            }
        });

        await invitation.update({ status: 'accepted' });

        try {
            const [newMember, allMemberIds] = await Promise.all([
                User.findByPk(userId, {
                    attributes: ['id', 'firstName', 'lastName'],
                    include: [
                        { model: Role, as: 'role', attributes: ['key'] },
                        { model: BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
                    ]
                }),
                this.getCommunityMemberIds(invitation.communityId)
            ]);

            const newMemberName = this._buildUserDisplayName(newMember);

            await notificationService.notifyCommunityMembers(
                allMemberIds.filter(memberId => memberId !== userId),
                userId,
                newMemberName,
                'community_member_join',
                invitation.communityId,
                invitation.community.name,
                invitation.communityId
            );
        } catch (error) {
            console.error('Error sending community member join notifications:', error);
        }

        return {
            message: 'Invitation accepted successfully',
            community: invitation.community
        };
    }

    /**
     * Rechazar invitación por token (desde email)
     */
    async rejectInvitation(token, userId) {
        const invitation = await CommunityInvitation.findOne({
            where: { token, status: 'pending' },
            include: [{ model: Community, as: 'community' }]
        });

        if (!invitation) {
            throw new Error('Invalid or expired invitation');
        }
        if (invitation.expiresAt < new Date()) {
            await invitation.update({ status: 'expired' });
            throw new Error('Invitation has expired');
        }

        await invitation.update({ status: 'rejected' });
        return { message: 'Invitation rejected successfully' };
    }

    /**
     * Rechazar invitación por ID (desde app)
     */
    async rejectInvitationById(invitationId, userId) {
        const userEmail = await this._getUserEmail(userId);
        const invitation = await CommunityInvitation.findOne({
            where: {
                id: invitationId,
                inviteeEmail: userEmail,
                status: 'pending'
            },
            include: [{ model: Community, as: 'community' }]
        });

        if (!invitation) {
            throw new Error('Invitation not found or unauthorized');
        }
        if (invitation.expiresAt < new Date()) {
            await invitation.update({ status: 'expired' });
            throw new Error('Invitation has expired');
        }

        await invitation.update({ status: 'rejected' });
        return { message: 'Invitation rejected successfully' };
    }

    /**
     * Cancelar invitación (solo creador de comunidad)
     */
    async cancelInvitation(invitationId, userId) {
        const invitation = await CommunityInvitation.findByPk(invitationId, {
            include: [{ model: Community, as: 'community' }]
        });

        if (!invitation) {
            throw new Error('Invitation not found');
        }
        if (invitation.community.creatorId !== userId) {
            throw new Error('Only community creator can cancel invitations');
        }
        if (invitation.status !== 'pending') {
            throw new Error('Only pending invitations can be cancelled');
        }

        await invitation.update({ status: 'cancelled' });
        return { message: 'Invitation cancelled successfully' };
    }

    /**
     * Obtener membresías de comunidades del usuario (creadas + miembro)
     */
    async getUserCommunityMemberships(userId, { page = 1, limit = 10, status = null } = {}) {
        const offset = (page - 1) * limit;

        const memberWhere = { userId };
        if (status) memberWhere.status = status;

        const [memberRequests, createdCommunities, membersInfo] = await Promise.all([
            // Comunidades donde soy miembro (aprobado o pendiente)
            CommunityRequest.findAll({
                where: memberWhere,
                include: [{
                    model: Community,
                    as: 'community',
                    where: { isActive: true },
                    include: [this._getCommunityInclude()]
                }],
                order: [['created_at', 'DESC']]
            }),
            Community.findAll({
                where: { creatorId: userId, isActive: true },
                include: [this._getCommunityInclude()],
                order: [['created_at', 'DESC']]
            }),
            // Roles y estados detallados en las comunidades
            CommunityMember.findAll({
                where: { userId },
                attributes: ['communityId', 'role', 'status']
            })
        ]);

        const memberInfoMap = new Map(membersInfo.map(m => [m.communityId, m]));

        const allCommunities = [
            ...createdCommunities.map(community => ({
                role: 'creator',
                isAdmin: true,
                status: 'approved',
                community: formatCommunityResponse(community, community.creator),
                created_at: community.created_at
            })),
            ...memberRequests.map(request => {
                const memberInfo = memberInfoMap.get(request.community.id);
                const role = memberInfo?.role || 'member';
                const isAdmin = role === 'admin';

                return {
                    role: role,
                    isAdmin: isAdmin,
                    status: request.status,
                    community: formatCommunityResponse(request.community, request.community.creator),
                    created_at: request.created_at
                };
            })
        ];

        const sortedCommunities = allCommunities.sort((a, b) =>
            new Date(b.created_at) - new Date(a.created_at)
        );

        const total = sortedCommunities.length;
        const paginatedData = sortedCommunities.slice(offset, offset + parseInt(limit));

        return {
            data: paginatedData,
            pagination: this._buildPagination(page, limit, total)
        };
    }

    /**
     * Obtener mis invitaciones pendientes
     */
    async getMyPendingInvitations(userId, { page = 1, limit = 10 } = {}) {
        const offset = (page - 1) * limit;

        const { count, rows } = await CommunityInvitation.findAndCountAll({
            where: {
                inviteeEmail: await this._getUserEmail(userId),
                status: 'pending',
                expiresAt: { [Op.gt]: new Date() }
            },
            include: [{
                model: Community,
                as: 'community',
                include: [this._getCommunityInclude()]
            }],
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['created_at', 'DESC']]
        });

        return {
            data: rows.map(invitation => ({
                id: invitation.id,
                token: invitation.token,
                expiresAt: invitation.expiresAt,
                community: formatCommunityResponse(invitation.community, invitation.community.creator),
                created_at: invitation.created_at
            })),
            pagination: this._buildPagination(page, limit, count)
        };
    }

    /**
     * Obtener invitaciones que envié
     */
    async getMySentInvitations(userId, { page = 1, limit = 10, status = 'pending' } = {}) {
        const offset = (page - 1) * limit;

        const where = { inviterId: userId, status };

        const { count, rows } = await CommunityInvitation.findAndCountAll({
            where,
            include: [
                {
                    model: Community,
                    as: 'community',
                    attributes: ['id', 'name']
                }
            ],
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['created_at', 'DESC']]
        });

        const inviteeEmails = rows.map(inv => inv.inviteeEmail);
        const inviteeUsers = await User.findAll({
            where: { email: { [Op.in]: inviteeEmails } },
            attributes: ['id', 'email', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'],
            include: [
                { model: Role, as: 'role', attributes: ['key'] },
                { model: BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
            ]
        });

        const userMap = inviteeUsers.reduce((acc, user) => {
            acc[user.email] = user;
            return acc;
        }, {});

        return {
            data: rows.map(invitation => {
                const inviteeUser = userMap[invitation.inviteeEmail];
                return {
                    id: invitation.id,
                    status: invitation.status,
                    expiresAt: invitation.expiresAt,
                    community: {
                        id: invitation.community.id,
                        name: invitation.community.name
                    },
                    invitee: inviteeUser ? {
                        id: inviteeUser.id,
                        firstName: inviteeUser.firstName,
                        lastName: inviteeUser.lastName,
                        email: inviteeUser.email,
                        avatarUrl: inviteeUser.avatarUrl,
                        role: inviteeUser.role.key,
                        representative: inviteeUser.businessProfile?.representative || null
                    } : {
                        email: invitation.inviteeEmail,
                        firstName: 'Usuario',
                        lastName: 'No registrado'
                    },
                    created_at: invitation.created_at
                };
            }),
            pagination: this._buildPagination(page, limit, count)
        };
    }

    /**
     * Buscar usuarios para invitar a comunidad
     */
    async searchUsersToInvite(communityId, { search = '', page = 1, limit = 10 } = {}, requesterId) {
        const offset = (page - 1) * limit;

        const [existingMembers, existingInvitations, community] = await Promise.all([
            CommunityRequest.findAll({
                where: { communityId, status: 'approved' },
                attributes: ['userId']
            }),
            CommunityInvitation.findAll({
                where: {
                    communityId,
                    status: 'pending',
                    expiresAt: { [Op.gt]: new Date() }
                },
                attributes: ['inviteeEmail']
            }),
            Community.findByPk(communityId, { attributes: ['creatorId'] })
        ]);

        const excludeUserIds = existingMembers.map(m => m.userId);
        const excludeEmails = existingInvitations.map(i => i.inviteeEmail);

        if (community?.creatorId) {
            excludeUserIds.push(community.creatorId);
        }
        if (requesterId) {
            excludeUserIds.push(requesterId);
        }

        const where = {
            id: { [Op.notIn]: excludeUserIds },
            email: { [Op.notIn]: excludeEmails },
            isActive: true,
            emailVerified: true
        };

        if (search) {
            where[Op.or] = [
                { firstName: { [Op.iLike]: `%${search}%` } },
                { lastName: { [Op.iLike]: `%${search}%` } },
                { email: { [Op.iLike]: `%${search}%` } }
            ];
        }

        const { count, rows } = await User.findAndCountAll({
            where,
            attributes: ['id', 'firstName', 'lastName', 'email', 'avatarUrl', 'approvalStatus', 'occupation'],
            include: [
                {
                    model: Role,
                    as: 'role',
                    attributes: ['key'],
                    where: { key: { [Op.ne]: 'super_admin' } }
                },
                { model: BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
            ],
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['firstName', 'ASC']]
        });

        return {
            data: rows.map(user => ({
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                avatarUrl: user.avatarUrl,
                role: user.role.key,
                representative: user.businessProfile?.representative || null
            })),
            pagination: this._buildPagination(page, limit, count)
        };
    }

    /**
     * Abandonar comunidad
     */
    async leaveCommunity(communityId, userId) {
        const [community, memberRequest, adminRole, communityMember] = await Promise.all([
            Community.findByPk(communityId),
            CommunityRequest.findOne({
                where: { communityId, userId, status: 'approved' }
            }),
            CommunityAdmin.findOne({
                where: { communityId, userId, status: 'accepted' }
            }),
            CommunityMember.findOne({
                where: { communityId, userId }
            })
        ]);

        if (!community) {
            throw new Error('Community not found');
        }
        if (community.creatorId === userId) {
            throw new Error('Community creator cannot leave community');
        }
        if (!memberRequest) {
            throw new Error('User is not a member of this community');
        }

        await CommunityMembershipHistory.create({
            communityId,
            userId,
            exitType: 'voluntary',
            previousRole: adminRole ? 'admin' : 'member',
            exitDate: new Date()
        });

        // Eliminar admin role si existe
        if (adminRole) {
            await adminRole.destroy();
        }

        // Eliminar de community_members
        if (communityMember) {
            await communityMember.destroy();
        }

        await memberRequest.destroy();
        return { message: 'Left community successfully' };
    }

    /**
     * Expulsar miembro
     */
    async removeMember(communityId, targetUserId, userId, reason = null) {
        const [community, memberRequest, targetUser, adminRole, communityMember] = await Promise.all([
            Community.findByPk(communityId),
            CommunityRequest.findOne({
                where: { communityId, userId: targetUserId, status: 'approved' }
            }),
            User.findByPk(targetUserId, {
                attributes: ['id', 'firstName', 'lastName'],
                include: [
                    { model: Role, as: 'role', attributes: ['key'] },
                    { model: BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
                ]
            }),
            CommunityAdmin.findOne({
                where: { communityId, userId: targetUserId, status: 'accepted' }
            }),
            CommunityMember.findOne({
                where: { communityId, userId: targetUserId }
            })
        ]);

        if (!community) {
            throw new Error('Community not found');
        }

        await this._validateAdminPermissions(communityId, userId);

        if (targetUserId === userId) {
            throw new Error('Cannot remove yourself from community');
        }
        if (!memberRequest) {
            throw new Error('User is not a member of this community');
        }

        await CommunityMembershipHistory.create({
            communityId,
            userId: targetUserId,
            exitType: 'removed',
            previousRole: adminRole ? 'admin' : 'member',
            exitReason: reason,
            removedBy: userId,
            exitDate: new Date()
        });

        // Eliminar admin role si existe
        if (adminRole) {
            await adminRole.destroy();
        }

        // Eliminar de community_members
        if (communityMember) {
            await communityMember.destroy();
        }

        await memberRequest.destroy();

        try {
            const adminUser = await User.findByPk(userId, { attributes: ['firstName', 'lastName'] });
            const adminName = adminUser ? `${adminUser.firstName} ${adminUser.lastName}`.trim() : 'Administrador';

            await notificationService.communityMemberRemoved(
                targetUserId,
                adminName,
                userId,
                communityId,
                community.name
            );
        } catch (error) {
            console.error('Error sending removal notification:', error);
        }

        return { message: 'Member removed successfully' };
    }

    /**
     * Obtener estado de membresía del usuario en una comunidad
     */
    async getUserMembershipStatus(communityId, userId) {
        const [community, memberRequest, communityMember] = await Promise.all([
            Community.findByPk(communityId, {
                attributes: ['id', 'creatorId'],
                include: [{
                    model: User,
                    as: 'creator',
                    attributes: ['id'],
                    include: [{ model: Role, as: 'role', attributes: ['key'] }]
                }]
            }),
            CommunityRequest.findOne({
                where: { communityId, userId },
                attributes: ['id', 'status']
            }),
            CommunityMember.findOne({
                where: { communityId, userId },
                attributes: ['role']
            })
        ]);

        if (!community) {
            throw new Error('Community not found');
        }

        const userRole = communityMember?.role || 'member';
        const isAdmin = userRole === 'admin';
        const isModerator = userRole === 'moderator';

        const creatorRole = community.creator?.role?.key;
        const isRestrictedCommunity = ['empresa', 'parque_industrial'].includes(creatorRole);

        if (community.creatorId === userId) {
            return {
                status: 'creator',
                canLeave: false,
                canRequest: false,
                isAdmin: true,
                canPost: true
            };
        }

        if (memberRequest) {
            const isApproved = memberRequest.status === 'approved';
            let canPost = false;

            if (isApproved) {
                // Si la comunidad es restringida (Empresa/Parque), solo admins/moderadores pueden postear
                // Si no es restringida (Persona), todos los miembros aprobados pueden postear
                canPost = isRestrictedCommunity ? (isAdmin || isModerator) : true;
            }

            return {
                status: memberRequest.status,
                canLeave: isApproved,
                canRequest: false,
                requestId: memberRequest.id,
                isAdmin: isAdmin,
                canPost
            };
        }

        return {
            status: 'none',
            canLeave: false,
            canRequest: true,
            isAdmin: false,
            canPost: false
        };
    }

    /**
     * Obtener mis solicitudes enviadas
     */
    async getMySentRequests(userId, { page = 1, limit = 10, status = null } = {}) {
        const offset = (page - 1) * limit;

        const where = { userId };
        if (status) where.status = status;

        const { count, rows } = await CommunityRequest.findAndCountAll({
            where,
            include: [{
                model: Community,
                as: 'community',
                where: { isActive: true },
                include: [this._getCommunityInclude()]
            }],
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['created_at', 'DESC']]
        });

        return {
            data: rows.map(request => ({
                id: request.id,
                status: request.status,
                message: request.message,
                community: formatCommunityResponse(request.community, request.community.creator),
                created_at: request.created_at,
                updated_at: request.updated_at
            })),
            pagination: this._buildPagination(page, limit, count)
        };
    }

    /**
     * Obtener solicitudes de todas mis comunidades o de una específica
     */
    async getAllMyCommunitiesRequests(userId, { page = 1, limit = 10, status = null, communityId = null } = {}) {
        const offset = (page - 1) * limit;

        let communityIds;

        if (communityId) {
            try {
                await this._validateAdminPermissions(communityId, userId);
                communityIds = [communityId];
            } catch (error) {
                throw new Error('Community not found or unauthorized');
            }
        } else {
            const [createdCommunities, adminCommunities] = await Promise.all([
                Community.findAll({
                    where: { creatorId: userId, isActive: true },
                    attributes: ['id']
                }),
                CommunityAdmin.findAll({
                    where: { userId, status: 'accepted' },
                    include: [{
                        model: Community,
                        as: 'community',
                        where: { isActive: true },
                        attributes: ['id']
                    }]
                })
            ]);

            const createdIds = createdCommunities.map(c => c.id);
            const adminIds = adminCommunities.map(a => a.community.id);
            communityIds = [...new Set([...createdIds, ...adminIds])];
        }

        if (communityIds.length === 0) {
            return {
                data: [],
                pagination: this._buildPagination(page, limit, 0)
            };
        }

        const where = { communityId: { [Op.in]: communityIds } };
        if (status) where.status = status;

        const { count, rows } = await CommunityRequest.findAndCountAll({
            where,
            include: [
                {
                    model: Community,
                    as: 'community',
                    include: [this._getCommunityInclude()]
                },
                {
                    model: User,
                    as: 'user',
                    attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation', 'email', 'phone', 'industry', 'company'],
                    include: [
                        { model: Role, as: 'role', attributes: ['key'] },
                        { model: BusinessProfile, as: 'businessProfile', attributes: ['representative', 'industry'], required: false }
                    ]
                }
            ],
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['created_at', 'DESC']]
        });

        const userIds = rows.map(r => r.userId);
        const histories = await CommunityMembershipHistory.findAll({
            where: {
                userId: { [Op.in]: userIds },
                communityId: { [Op.in]: communityIds }
            },
            order: [['exit_date', 'DESC']]
        });

        const historyMap = {};
        histories.forEach(h => {
            const key = `${h.userId}_${h.communityId}`;
            if (!historyMap[key]) {
                historyMap[key] = h;
            }
        });

        const groupedRequests = rows.reduce((acc, request) => {
            const communityId = request.community.id;
            if (!acc[communityId]) {
                acc[communityId] = {
                    community: formatCommunityResponse(request.community, request.community.creator),
                    requests: []
                };
            }

            const requestData = formatCommunityRequestResponse(request, request.user);

            const historyKey = `${request.userId}_${communityId}`;
            const history = historyMap[historyKey];

            if (history) {
                requestData.wasRemoved = history.exitType === 'removed' || history.exitType === 'blocked';
            } else {
                requestData.wasRemoved = false;
            }

            acc[communityId].requests.push(requestData);
            return acc;
        }, {});

        return {
            data: Object.values(groupedRequests),
            pagination: this._buildPagination(page, limit, count)
        };
    }

    /**
     * Obtener miembros de una comunidad
     */
    async getCommunityMembers(communityId, { page = 1, limit = 10 } = {}) {
        const offset = (page - 1) * limit;

        // Verificar que la comunidad existe
        const community = await Community.findByPk(communityId);
        if (!community) {
            throw new Error('Community not found');
        }

        // Obtener miembros aprobados + creador
        const [memberRequests, creator, creatorAdminInfo] = await Promise.all([
            CommunityRequest.findAndCountAll({
                where: { communityId, status: 'approved' },
                include: [{
                    model: User,
                    as: 'user',
                    attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation', 'bannerUrl', 'bio', 'province', 'city', 'industry', 'company', 'phone', 'emailVerified', 'email'],
                    include: [
                        { model: Role, as: 'role', attributes: ['key'] },
                        { model: BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
                    ]
                }],
                limit: parseInt(limit),
                offset: parseInt(offset),
                order: [['created_at', 'ASC']]
            }),
            User.findByPk(community.creatorId, {
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation', 'bannerUrl', 'bio', 'province', 'city', 'industry', 'company', 'phone', 'emailVerified', 'email'],
                include: [
                    { model: Role, as: 'role', attributes: ['key'] },
                    { model: BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
                ]
            }),
            // Obtener información de bloqueo del creador (si existe)
            CommunityAdmin.findOne({
                where: { communityId, userId: community.creatorId },
                attributes: ['isActive', 'blockedAt', 'blockReason']
            })
        ]);

        // Obtener información de bloqueo y roles para todos los miembros
        const memberUserIds = memberRequests.rows.map(request => request.userId);
        const [adminInfos, membersDetails] = await Promise.all([
            CommunityAdmin.findAll({
                where: {
                    communityId,
                    userId: { [Op.in]: memberUserIds }
                },
                attributes: ['userId', 'isActive', 'blockedAt', 'blockReason']
            }),
            CommunityMember.findAll({
                where: {
                    communityId,
                    userId: { [Op.in]: memberUserIds }
                },
                attributes: ['userId', 'role']
            })
        ]);

        // Crear mapa de información de bloqueo
        const adminInfoMap = adminInfos.reduce((acc, admin) => {
            acc[admin.userId] = {
                isBlocked: !admin.isActive,
                blockedAt: admin.blockedAt,
                blockReason: admin.blockReason
            };
            return acc;
        }, {});

        // Crear mapa de roles
        const roleMap = new Map(membersDetails.map(m => [m.userId, m.role]));

        // Formatear miembros usando el formatter existente
        const { formatContactUserResponse } = await import('../utils/responseFormatter.js');

        const members = memberRequests.rows.map(request => {
            const adminInfo = adminInfoMap[request.userId] || { isBlocked: false, blockedAt: null, blockReason: null };
            return {
                ...formatContactUserResponse(request.user),
                role: roleMap.get(request.userId) || 'member',
                joinedAt: request.created_at,
                isBlocked: adminInfo.isBlocked,
                blockedAt: adminInfo.blockedAt,
                blockReason: adminInfo.blockReason
            };
        });

        // Agregar creador si no está en la página actual de miembros
        let allMembers = members;
        if (page === 1) {
            const creatorBlockInfo = creatorAdminInfo ? {
                isBlocked: !creatorAdminInfo.isActive,
                blockedAt: creatorAdminInfo.blockedAt,
                blockReason: creatorAdminInfo.blockReason
            } : { isBlocked: false, blockedAt: null, blockReason: null };

            const creatorFormatted = {
                ...formatContactUserResponse(creator),
                role: 'creator',
                joinedAt: community.created_at,
                isBlocked: creatorBlockInfo.isBlocked,
                blockedAt: creatorBlockInfo.blockedAt,
                blockReason: creatorBlockInfo.blockReason
            };
            allMembers = [creatorFormatted, ...members];
        }

        // Calcular total incluyendo creador
        const totalMembers = memberRequests.count + 1;

        return {
            data: allMembers,
            pagination: this._buildPagination(page, limit, totalMembers),
            membersCount: totalMembers
        };
    }

    /**
     * Cambiar rol de usuario en comunidad
     */
    async changeUserRole(communityId, targetUserId, newRole, creatorId) {
        const [community, targetUser, existingAdmin, memberRequest] = await Promise.all([
            this._validateCommunityOwnership(communityId, creatorId, true),
            User.findByPk(targetUserId, { attributes: ['id', 'firstName', 'lastName'] }),
            CommunityAdmin.findOne({ where: { communityId, userId: targetUserId } }),
            CommunityRequest.findOne({ where: { communityId, userId: targetUserId, status: 'approved' } })
        ]);

        if (!targetUser) {
            throw new Error('User not found');
        }
        if (targetUserId === creatorId) {
            throw new Error('Cannot change creator role');
        }
        if (!memberRequest) {
            throw new Error('User must be a community member first');
        }

        const validRoles = ['admin', 'member', 'moderator'];
        if (!validRoles.includes(newRole)) {
            throw new Error('Invalid role. Must be "admin", "member" or "moderator"');
        }

        let result;
        let roleChanged = false;

        if (newRole === 'admin' || newRole === 'moderator') {
            if (newRole === 'admin' && existingAdmin) {
                return {
                    message: 'User is already an admin',
                    userId: targetUserId,
                    currentRole: 'admin',
                    action: 'no_change'
                };
            }

            // Actualizar o crear registro de admin
            if (existingAdmin) {
                await existingAdmin.update({ isActive: true });
            } else {
                await CommunityAdmin.create({
                    communityId,
                    userId: targetUserId,
                    invitedBy: creatorId,
                    status: 'accepted',
                    isActive: true
                });
            }

            // Sincronizar CommunityMember
            const communityMember = await CommunityMember.findOne({
                where: { communityId, userId: targetUserId }
            });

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

            result = {
                message: `User promoted to ${newRole} successfully`,
                userId: targetUserId,
                previousRole: 'member',
                newRole: newRole,
                action: 'changed'
            };
            roleChanged = true;
        } else if (newRole === 'member') {
            if (!existingAdmin) {
                const communityMember = await CommunityMember.findOne({
                    where: { communityId, userId: targetUserId }
                });

                if (communityMember && communityMember.role === 'member') {
                    return {
                        message: 'User is already a member',
                        userId: targetUserId,
                        currentRole: 'member',
                        action: 'no_change'
                    };
                }
            }

            // Desactivar o eliminar registro de admin
            if (existingAdmin) {
                await existingAdmin.destroy();
            }

            // Sincronizar CommunityMember a rol 'member'
            const communityMember = await CommunityMember.findOne({
                where: { communityId, userId: targetUserId }
            });

            if (communityMember) {
                await communityMember.update({ role: 'member' });
            }

            result = {
                message: 'User demoted to member successfully',
                userId: targetUserId,
                previousRole: 'admin/moderator',
                newRole: 'member',
                action: 'changed'
            };
            roleChanged = true;
        }

        if (roleChanged) {
            try {
                const actorName = this._buildUserDisplayName(community.creator);

                // Traducir rol a castellano para la notificación
                const rolesMap = {
                    member: 'miembro',
                    moderator: 'moderador',
                    admin: 'administrador'
                };
                const displayRole = rolesMap[newRole] || newRole;

                const notifications = [
                    notificationService.communityRoleChanged(
                        targetUserId,
                        actorName,
                        creatorId,
                        communityId,
                        community.name,
                        displayRole
                    )
                ];

                await Promise.allSettled(notifications);
            } catch (error) {
                console.error('Error sending role change notifications:', error);
            }
        }

        return result;
    }

    /**
     * Obtener administradores de una comunidad
     */
    async getCommunityAdmins(communityId, requesterId) {
        // Verificar que el usuario tenga permisos (creador o admin)
        await this._validateAdminPermissions(communityId, requesterId);

        const admins = await CommunityAdmin.findAll({
            where: { communityId, status: 'accepted' },
            include: [{
                model: User,
                as: 'user',
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation', 'bannerUrl', 'bio', 'province', 'city', 'industry', 'company', 'phone', 'emailVerified', 'email'],
                include: [
                    { model: Role, as: 'role', attributes: ['key'] },
                    { model: BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
                ]
            }],
            order: [['created_at', 'ASC']]
        });

        // Obtener creador
        const community = await Community.findByPk(communityId, {
            include: [{
                model: User,
                as: 'creator',
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation', 'bannerUrl', 'bio', 'province', 'city', 'industry', 'company', 'phone', 'emailVerified', 'email'],
                include: [
                    { model: Role, as: 'role', attributes: ['key'] },
                    { model: BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
                ]
            }]
        });

        const adminUserIds = admins.map(admin => admin.userId);
        const [membersRoles, { formatContactUserResponse }] = await Promise.all([
            CommunityMember.findAll({
                where: {
                    communityId,
                    userId: { [Op.in]: adminUserIds }
                },
                attributes: ['userId', 'role']
            }),
            import('../utils/responseFormatter.js')
        ]);

        const roleMap = new Map(membersRoles.map(m => [m.userId, m.role]));

        // Formatear con diferenciación por rol para company y tipo de cuenta
        const formatAdminUser = (user) => {
            const formatted = formatContactUserResponse(user);
            const roleKey = user.role?.key;
            const isBusinessOrPark = roleKey === 'empresa' || roleKey === 'parque_industrial';

            // Corregir campo company según rol
            if (isBusinessOrPark) {
                formatted.company = user.firstName;
            }

            // Agregar tipo de cuenta explícitamente
            formatted.accountType = roleKey === 'empresa' ? 'empresa' :
                roleKey === 'parque_industrial' ? 'parque_industrial' :
                    'persona';

            return formatted;
        };

        const adminsList = [
            // Creador siempre primero
            {
                ...formatAdminUser(community.creator),
                role: 'creator',
                joinedAt: community.created_at
            },
            // Solo Administradores (se excluyen moderadores por requerimiento)
            ...admins
                .filter(admin => roleMap.get(admin.userId) === 'admin')
                .map(admin => ({
                    ...formatAdminUser(admin.user),
                    role: 'admin',
                    joinedAt: admin.created_at
                }))
        ];

        return {
            data: adminsList,
            adminsCount: adminsList.length
        };
    }

    /**
     * Eliminar comunidad (soft delete)
     */
    async deleteCommunity(communityId, userId) {
        const community = await this._validateCommunityOwnership(communityId, userId);
        await community.update({ isActive: false });
        return { message: 'Comunidad eliminada exitosamente' };
    }

    // Métodos helper privados
    async _validateCommunityCreator(userId) {
        const user = await User.findByPk(userId, {
            include: [{ model: Role, as: 'role' }],
            attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation', 'planActual']
        });

        if (!user) {
            throw new Error('Usuario no encontrado');
        }

        const roleKey = user.role.key;
        // Sin planes pagos, cualquiera puede crear comunidades sin límite.
        const plan = PAYMENTS_ENABLED ? (user.planActual || 'free') : UNLIMITED_PLAN_KEY;

        // Obtener comunidades existentes
        const existingCommunities = await Community.count({
            where: { creatorId: userId, isActive: true }
        });

        // Validar según rol y plan
        if (roleKey === 'persona') {
            if (plan === 'free') {
                throw new Error('Free plan users cannot create communities');
            }
            if (plan === 'basic' && existingCommunities >= 1) {
                throw new Error('Basic plan users can create maximum 1 community');
            }
            // Plan full: sin restricciones
        } else if (roleKey === 'empresa' || roleKey === 'parque_industrial') {
            if (plan === 'free' && existingCommunities >= 1) {
                throw new Error('Free plan users can create maximum 1 community');
            }
            if (plan === 'basic' && existingCommunities >= 2) {
                throw new Error('Basic plan users can create maximum 2 communities');
            }
            // Plan full: sin restricciones
        } else {
            throw new Error('Invalid role for creating communities');
        }

        return user;
    }

    async _validateCommunityOwnership(communityId, userId, includeCreator = false) {
        const include = includeCreator ? [{
            model: User,
            as: 'creator',
            attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'],
            include: [{ model: BusinessProfile, as: 'businessProfile', attributes: ['representative'] }]
        }] : [];

        const community = await Community.findByPk(communityId, { include });

        if (!community) {
            throw new Error('Comunidad no encontrada');
        }
        if (community.creatorId !== userId) {
            throw new Error('Solo el creador de la comunidad puede realizar esta acción');
        }

        return community;
    }

    _buildInviterName(creator) {
        const { firstName, lastName, businessProfile } = creator;

        // Si tiene business profile, usar representative
        if (businessProfile?.representative) {
            return businessProfile.representative;
        }

        // Construir nombre personal, manejando nulls
        const nameParts = [];
        if (firstName) nameParts.push(firstName);
        if (lastName) nameParts.push(lastName);

        return nameParts.length > 0 ? nameParts.join(' ') : 'Usuario de hive';
    }

    async _processFileUpload(fileData, folder, fileName) {
        if (!fileData) return null;

        if (fileData.startsWith('data:')) {
            const base64Data = fileData.split(',')[1];
            return process.env.NODE_ENV === 'test'
                ? `https://test-bucket.s3.amazonaws.com/${fileName}.jpg`
                : await uploadToS3(folder, base64Data, fileName);
        }

        return fileData;
    }

    _buildCommunityFilters(sector, search) {
        const where = { isActive: true };

        if (sector) where.sector = sector;
        if (search) {
            where[Op.or] = [
                { name: { [Op.iLike]: `%${search}%` } },
                { bio: { [Op.iLike]: `%${search}%` } }
            ];
        }

        return where;
    }

    _buildSearchFilters(query) {
        const where = { isActive: true };

        // Si no hay query, retornar solo el filtro básico (todas las comunidades)
        if (!query) {
            return where;
        }

        const searchTerm = `%${query.toLowerCase()}%`;
        where[Op.or] = [
            { name: { [Op.iLike]: searchTerm } },
            { sector: { [Op.iLike]: searchTerm } },
            { bio: { [Op.iLike]: searchTerm } }
        ];

        return where;
    }

    _getCommunityInclude() {
        return {
            model: User,
            as: 'creator',
            attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation', 'planActual'],
            include: [
                { model: Role, as: 'role', attributes: ['key', 'name'] },
                { model: BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
            ]
        };
    }

    async _getUserEmail(userId) {
        const user = await User.findByPk(userId, { attributes: ['email'] });
        return user?.email;
    }

    _buildPagination(page, limit, count) {
        return {
            page: parseInt(page),
            limit: parseInt(limit),
            total: count,
            pages: Math.ceil(count / limit)
        };
    }

    _buildUserDisplayName(user) {
        if (!user || !user.role) {
            return user?.firstName || 'Usuario de hive';
        }
        if (user.role.key === 'persona') {
            return `${user.firstName} ${user.lastName}`.trim();
        }
        return user.businessProfile?.representative || user.firstName || 'Usuario de hive';
    }

    _getRoleDisplayName(roleKey) {
        const roleNames = {
            persona: 'Persona',
            empresa: 'Inmobiliaria',
            parque_industrial: 'Inmobiliaria',
            super_admin: 'Administrador'
        };
        return roleNames[roleKey] || 'Usuario';
    }

    /**
     * Cancelar mi solicitud de unión
     */
    async cancelMyJoinRequest(requestId, userId) {
        const request = await CommunityRequest.findOne({
            where: {
                id: requestId,
                userId,
                status: 'pending'
            },
            include: [{ model: Community, as: 'community' }]
        });

        if (!request) {
            throw new Error('Solicitud no encontrada o no autorizada');
        }

        await request.destroy();
        return { message: 'Solicitud de unión cancelada exitosamente' };
    }

    async _validateAdminPermissions(communityId, userId) {
        const community = await Community.findByPk(communityId);
        if (!community) {
            throw new Error('Comunidad no encontrada');
        }

        // Si es el creador, tiene permisos
        if (community.creatorId === userId) {
            return true;
        }

        // Verificar si es admin
        const adminRole = await CommunityAdmin.findOne({
            where: { communityId, userId, status: 'accepted' }
        });

        if (!adminRole) {
            throw new Error('Solo el creador de la comunidad o administradores pueden realizar esta acción');
        }

        return true;
    }

    /**
     * Obtener IDs de todos los miembros de una comunidad (para notificaciones)
     */
    async getCommunityMemberIds(communityId) {
        const [community, memberRequests] = await Promise.all([
            Community.findByPk(communityId, { attributes: ['creatorId'] }),
            CommunityRequest.findAll({
                where: { communityId, status: 'approved' },
                attributes: ['userId']
            })
        ]);

        if (!community) {
            return [];
        }

        // Incluir creador + miembros aprobados
        const memberIds = [community.creatorId, ...memberRequests.map(r => r.userId)];
        return [...new Set(memberIds)]; // Eliminar duplicados
    }

    async _getCommunityAdmins(communityId) {
        return await CommunityAdmin.findAll({
            where: { communityId, status: 'accepted' },
            attributes: ['userId']
        });
    }

    async _getCommunityMembersCount(communityId) {
        const membersCount = await CommunityRequest.count({
            where: { communityId, status: 'approved' }
        });
        return membersCount + 1; // +1 por el creador
    }
}

export default new CommunityService();