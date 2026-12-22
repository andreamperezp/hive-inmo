import { Op } from 'sequelize';
import dbManager from '../../database/manager.js';
import uploadToS3 from '../middlewares/uploadToS3.js';
import { formatPostResponse, formatCommentResponse, formatReplyResponse, formatFeedItemResponse } from '../utils/responseFormatter.js';
import notificationService from './notificationService.js';

const { Post, Comment, Reaction, Reply, ReplyReaction, User, Role, Community, CommunityRequest, CommunityMember, CommunityAdmin } = dbManager.models;

class PostService {
    async createPost(userId, { content, mediaFile, visibility = 'public', communityId = null, linkPreview = null }) {
        if (!content && !mediaFile) {
            throw new Error('Either content or media file is required');
        }

        let communityName = null;
        let isMember = false;

        if (communityId) {
            const community = await Community.findByPk(communityId, {
                include: [{
                    model: User,
                    as: 'creator',
                    include: [{ model: Role, as: 'role' }]
                }]
            });

            if (!community) {
                throw new Error('Community not found');
            }

            communityName = community.name;
            isMember = true;
            visibility = community.visibility;

            if (community.creatorId !== userId) {
                const blockedMember = await CommunityMember.findOne({
                    where: { communityId, userId, status: 'blocked' }
                });

                if (blockedMember) {
                    throw new Error('You are blocked from this community');
                }

                const membership = await CommunityMember.findOne({
                    where: { communityId, userId, status: 'active' }
                });

                const approvedRequest = await CommunityRequest.findOne({
                    where: { communityId, userId, status: 'approved' }
                });

                if (!membership && !approvedRequest) {
                    throw new Error('User is not a member of this community');
                }

                const creatorRole = community.creator?.role?.key;
                const isBusinessOrParkCommunity = creatorRole === 'empresa' || creatorRole === 'parque_industrial';

                if (isBusinessOrParkCommunity) {
                    const userRoleInCommunity = membership?.role || 'member';
                    const canPost = ['creator', 'admin', 'moderator'].includes(userRoleInCommunity);

                    if (!canPost) {
                        throw new Error('Only the creator, administrators, and moderators can post in this community.');
                    }
                }
            }
        }

        let mediaUrl = null;
        if (mediaFile) {
            mediaUrl = process.env.NODE_ENV === 'test'
                ? 'https://test-bucket.s3.amazonaws.com/test-file.jpg'
                : await uploadToS3('posts', mediaFile, `${userId}-${Date.now()}`);
        }

        const postData = { userId, content, mediaUrl, visibility, communityId };

        if (linkPreview) {
            postData.linkPreviewUrl = linkPreview.url || null;
            postData.linkPreviewTitle = linkPreview.title || null;
            postData.linkPreviewDescription = linkPreview.description || null;
            postData.linkPreviewImage = linkPreview.image || null;
            postData.linkPreviewFavicon = linkPreview.favicon || null;
            postData.linkPreviewDomain = linkPreview.domain || null;
        }

        const [post, user] = await Promise.all([
            Post.create(postData),
            User.findByPk(userId, { attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'] })
        ]);

        if (communityId) {
            try {
                const communityService = await import('./communityService.js').then(m => m.default);
                const memberIds = await communityService.getCommunityMemberIds(communityId);
                const authorName = user.firstName + (user.lastName ? ` ${user.lastName}` : '');

                await notificationService.notifyCommunityMembers(
                    memberIds,
                    userId,
                    authorName,
                    'community_post_new',
                    post.id,
                    communityName,
                    communityId
                );
            } catch (error) {
                console.error('Error sending community post notifications:', error);
            }
        }

        return formatPostResponse(post, user, [], null, [], isMember, communityName);
    }

    async updatePost(postId, userId, { content, mediaFile, visibility, communityId, removeMedia = false, linkPreview = null }) {
        const post = await Post.findOne({ where: { id: postId, isDeleted: false } });
        if (!post || post.userId !== userId) {
            throw new Error('Post not found or unauthorized');
        }

        const updateData = { content, visibility };
        if (communityId !== undefined) {
            updateData.communityId = communityId;
            if (communityId) {
                const community = await Community.findByPk(communityId, { attributes: ['visibility'] });
                if (community) {
                    updateData.visibility = community.visibility;
                }
            }
        }

        if (removeMedia) {
            updateData.mediaUrl = null;
        } else if (mediaFile) {
            updateData.mediaUrl = process.env.NODE_ENV === 'test'
                ? 'https://test-bucket.s3.amazonaws.com/test-file.jpg'
                : await uploadToS3('posts', mediaFile, `${userId}-${Date.now()}`);
        }

        if (linkPreview !== undefined) {
            if (linkPreview === null || Object.keys(linkPreview).length === 0) {
                updateData.linkPreviewUrl = null;
                updateData.linkPreviewTitle = null;
                updateData.linkPreviewDescription = null;
                updateData.linkPreviewImage = null;
                updateData.linkPreviewFavicon = null;
                updateData.linkPreviewDomain = null;
            } else {
                updateData.linkPreviewUrl = linkPreview.url || null;
                updateData.linkPreviewTitle = linkPreview.title || null;
                updateData.linkPreviewDescription = linkPreview.description || null;
                updateData.linkPreviewImage = linkPreview.image || null;
                updateData.linkPreviewFavicon = linkPreview.favicon || null;
                updateData.linkPreviewDomain = linkPreview.domain || null;
            }
        }

        const finalContent = content !== undefined ? content : post.content;
        const finalMediaUrl = removeMedia ? null : (mediaFile ? updateData.mediaUrl : post.mediaUrl);

        if (!finalContent && !finalMediaUrl) {
            throw new Error('Either content or media file is required');
        }

        const [updatedPost, user] = await Promise.all([
            post.update(updateData),
            User.findByPk(userId, { attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'] })
        ]);

        // Si la visibilidad cambió, propagar a los shares
        if (updateData.visibility && updateData.visibility !== post.visibility) {
            try {
                const { Share } = dbManager.models;
                // Si la comunidad es privada, los shares SIEMPRE deben ser privados
                // Si es publico, el share puede ser publico
                const newShareVisibility = updateData.visibility === 'public' ? 'public' : 'private';
                await Share.update(
                    { visibility: newShareVisibility },
                    { where: { postId, isDeleted: false } }
                );
            } catch (error) {
                console.error(`Error sincronizando visibilidad de shares para post ${postId}:`, error.message);
            }
        }

        return formatPostResponse(updatedPost, user);
    }

    async deletePost(postId, userId) {
        const post = await Post.findOne({ where: { id: postId, isDeleted: false } });
        if (!post || post.userId !== userId) {
            throw new Error('Post not found or unauthorized');
        }
        return await post.update({ isDeleted: true });
    }

    async getPostById(postId) {
        const post = await Post.findOne({
            where: {
                id: postId,
                isDeleted: false,
                approvalStatus: 'approved'
            },
            include: [
                { model: User, as: 'author', attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'] },
                {
                    model: Comment, as: 'comments',
                    where: { isDeleted: false }, required: false, limit: 5,
                    include: [{ model: User, as: 'author', attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'] }]
                },
                { model: Reaction, as: 'reactions', where: { isDeleted: false }, required: false, attributes: ['type', 'userId'] }
            ]
        });

        if (post) {
            return formatPostResponse(post, post.author, post.reactions || [], null, post.comments || []);
        }

        const { Share } = dbManager.models;
        const share = await Share.findOne({
            where: { id: postId, isDeleted: false },
            include: [
                { model: User, as: 'user', attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'] },
                {
                    model: Post, as: 'post',
                    where: { isDeleted: false },
                    include: [
                        { model: User, as: 'author', attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'] },
                        { model: Reaction, as: 'reactions', where: { isDeleted: false }, required: false, attributes: ['type', 'userId'] }
                    ]
                },
                { model: Reaction, as: 'reactions', where: { isDeleted: false }, required: false, attributes: ['type', 'userId'] },
                {
                    model: Comment, as: 'comments',
                    where: { isDeleted: false }, required: false, limit: 5,
                    include: [{ model: User, as: 'author', attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'] }]
                }
            ]
        });

        if (share) {
            const { formatShareResponse } = await import('../utils/responseFormatter.js');
            return formatShareResponse(share, share.user, share.post, share.post.author, share.reactions || [], null);
        }

        return null;
    }

    async getUserPosts(userId, page = 1, limit = 10, currentUserId = null) {
        const offset = (page - 1) * limit;

        const posts = await Post.findAndCountAll({
            where: {
                userId,
                isDeleted: false,
                approvalStatus: 'approved'
            },
            include: [
                { model: User, as: 'author', attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'] },
                { model: Reaction, as: 'reactions', where: { isDeleted: false }, required: false, attributes: ['type', 'userId'] }
            ],
            order: [['created_at', 'DESC']],
            limit, offset
        });

        const processedPosts = this._processPostsForFeed(posts.rows, currentUserId);

        return {
            data: processedPosts,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: posts.count,
                pages: Math.ceil(posts.count / limit)
            }
        };
    }

    async getAllPosts(page = 1, limit = 10, currentUserId = null) {
        const offset = (page - 1) * limit;

        let contactIds = [];
        if (currentUserId) {
            const { Contact } = dbManager.models;
            const contacts = await Contact.findAll({
                where: {
                    [Op.or]: [
                        { userId: currentUserId },
                        { contactId: currentUserId }
                    ]
                },
                attributes: ['userId', 'contactId']
            });

            contactIds = contacts.map(c =>
                c.userId === currentUserId ? c.contactId : c.userId
            );
        }

        const visibilityConditions = [
            { visibility: 'public' }
        ];

        if (currentUserId && contactIds.length > 0) {
            visibilityConditions.push({
                visibility: 'connections',
                userId: { [Op.in]: contactIds }
            });
        }

        const posts = await Post.findAndCountAll({
            where: {
                isDeleted: false,
                communityId: null,
                approvalStatus: 'approved',
                visibility: { [Op.ne]: 'private' },
                [Op.or]: visibilityConditions
            },
            include: [
                { model: User, as: 'author', attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'] },
                { model: Reaction, as: 'reactions', where: { isDeleted: false }, required: false, attributes: ['type', 'userId'] }
            ],
            order: [['created_at', 'DESC']],
            limit: Math.ceil(limit * 0.7),
            offset
        });

        const shareService = (await import('./shareService.js')).default;
        const shares = await shareService.getSharesForFeed(page, Math.ceil(limit * 0.3), null);

        const processedPosts = this._processPostsForFeed(posts.rows, currentUserId);
        const processedShares = shares.shares;

        const allItems = [...processedPosts, ...processedShares]
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
            .slice(0, limit);

        return {
            data: allItems,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: posts.count + shares.pagination.total,
                pages: Math.ceil((posts.count + shares.pagination.total) / limit)
            }
        };
    }

    async getFeed(page = 1, limit = 10, currentUserId = null) {
        const offset = (page - 1) * limit;

        if (currentUserId) {
            const { User } = dbManager.models;
            const user = await User.scope('includeDeleted').findByPk(currentUserId, {
                attributes: ['isActive', 'isDeleted']
            });

            if (user) {
                if (user.isDeleted) {
                    throw new Error('Account has been deleted');
                }
                if (!user.isActive) {
                    throw new Error('Account has been suspended');
                }
            }
        }

        let communityIds = [];
        let communityNames = {};
        if (currentUserId) {
            const { CommunityRequest, Community } = dbManager.models;

            const userCommunities = await CommunityRequest.findAll({
                where: { userId: currentUserId, status: 'approved' },
                attributes: ['communityId'],
                include: [{ model: Community, as: 'community', attributes: ['name'] }]
            });

            const createdCommunities = await Community.findAll({
                where: { creatorId: currentUserId },
                attributes: ['id', 'name']
            });

            const { CommunityMember } = dbManager.models;
            const blockedCommunities = await CommunityMember.findAll({
                where: {
                    userId: currentUserId,
                    status: 'blocked'
                },
                attributes: ['communityId']
            });
            const blockedIds = blockedCommunities.map(cm => cm.communityId);

            const memberIds = userCommunities
                .map(cr => cr.communityId)
                .filter(id => !blockedIds.includes(id));
            const creatorIds = createdCommunities.map(c => c.id);

            communityIds = [...new Set([...memberIds, ...creatorIds])];

            userCommunities.forEach(cr => {
                if (!blockedIds.includes(cr.communityId)) {
                    communityNames[cr.communityId] = cr.community?.name || '';
                }
            });
            createdCommunities.forEach(c => {
                communityNames[c.id] = c.name || '';
            });
        }

        const publicCommunities = await Community.findAll({
            where: { visibility: 'public' },
            attributes: ['id', 'name']
        });
        const publicCommunityIds = publicCommunities.map(c => c.id);

        publicCommunities.forEach(c => {
            if (!communityNames[c.id]) communityNames[c.id] = c.name;
        });

        const whereCondition = {
            isDeleted: false,
            approvalStatus: 'approved',
            [Op.or]: [
                { visibility: 'public', communityId: null },
                { communityId: { [Op.in]: publicCommunityIds } },
                ...(communityIds.length > 0 ? [{ communityId: { [Op.in]: communityIds } }] : [])
            ]
        };

        const posts = await Post.findAndCountAll({
            where: whereCondition,
            include: [
                { model: User, as: 'author', attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'] },
                { model: Reaction, as: 'reactions', where: { isDeleted: false }, required: false, attributes: ['type', 'userId'] }
            ],
            order: [['created_at', 'DESC']],
            limit: Math.ceil(limit * 0.7),
            offset
        });

        const shareService = (await import('./shareService.js')).default;
        const shares = await shareService.getSharesForFeed(page, Math.ceil(limit * 0.3), currentUserId, communityIds);

        const processedPosts = this._processPostsForFeed(posts.rows, currentUserId, communityIds, communityNames);
        const processedShares = shares.shares;

        const feedItems = [...processedPosts, ...processedShares]
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
            .slice(0, limit);

        return {
            data: feedItems,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: posts.count + shares.pagination.total,
                pages: Math.ceil((posts.count + shares.pagination.total) / limit)
            }
        };
    }

    async getUserFeed(userId, page = 1, limit = 10, currentUserId = null) {
        const offset = (page - 1) * limit;

        let isContact = false;
        if (currentUserId && currentUserId !== userId) {
            const { Contact } = dbManager.models;
            const contact = await Contact.findOne({
                where: {
                    [Op.or]: [
                        { userId: currentUserId, contactId: userId },
                        { userId, contactId: currentUserId }
                    ]
                }
            });
            isContact = !!contact;
        }

        const visibilityConditions = [];

        visibilityConditions.push({ visibility: 'public' });

        if (currentUserId === userId || isContact) {
            visibilityConditions.push({ visibility: 'private' });
        }

        const privateCommunities = await Community.findAll({
            where: { visibility: 'private' },
            attributes: ['id']
        });
        const privateCommunityIds = privateCommunities.map(c => c.id);

        let viewerCommunityIds = [];
        if (currentUserId) {
            const memberships = await CommunityRequest.findAll({
                where: { userId: currentUserId, status: 'approved' },
                attributes: ['communityId']
            });
            const created = await Community.findAll({
                where: { creatorId: currentUserId },
                attributes: ['id']
            });
            viewerCommunityIds = [...new Set([...memberships.map(m => m.communityId), ...created.map(c => c.id)])];
        }

        const whereCondition = {
            userId,
            isDeleted: false,
            approvalStatus: 'approved',
            [Op.or]: visibilityConditions
        };

        if (privateCommunityIds.length > 0) {
            const forbiddenIds = privateCommunityIds.filter(id => !viewerCommunityIds.includes(id));
            if (forbiddenIds.length > 0) {
                whereCondition[Op.and] = [
                    {
                        [Op.or]: [
                            { communityId: null },
                            { communityId: { [Op.notIn]: forbiddenIds } }
                        ]
                    }
                ];
            }
        }

        const posts = await Post.findAndCountAll({
            where: whereCondition,
            include: [
                { model: User, as: 'author', attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'] },
                { model: Reaction, as: 'reactions', where: { isDeleted: false }, required: false, attributes: ['type', 'userId'] }
            ],
            order: [['created_at', 'DESC']],
            limit: Math.ceil(limit * 0.7),
            offset
        });

        const shareService = (await import('./shareService.js')).default;
        const shares = await shareService.getUserShares(userId, page, Math.ceil(limit * 0.3), currentUserId, viewerCommunityIds);

        const processedPosts = this._processPostsForFeed(posts.rows, currentUserId, viewerCommunityIds);
        const processedShares = shares.shares;

        const feedItems = [...processedPosts, ...processedShares]
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
            .slice(0, limit);

        return {
            data: feedItems,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: posts.count + shares.pagination.total,
                pages: Math.ceil((posts.count + shares.pagination.total) / limit)
            }
        };
    }

    _processPostsForFeed(posts, currentUserId, communityIds = [], communityNames = {}) {
        return posts.map(post => {
            const communityName = post.communityId ? communityNames[post.communityId] : null;
            const isMember = post.communityId ? communityIds.includes(post.communityId) : false;
            return formatFeedItemResponse(post, currentUserId, communityName, isMember);
        });
    }



    async getCommunityPosts(communityId, page = 1, limit = 10, currentUserId = null) {
        const community = await Community.findByPk(communityId);
        if (!community) {
            throw new Error('Community not found');
        }

        if (community.visibility === 'private') {
            if (!currentUserId) {
                throw new Error('This community is private. Please log in to see its content.');
            }

            if (community.creatorId !== currentUserId) {
                const [membership, isAdmin, isBlocked] = await Promise.all([
                    CommunityRequest.findOne({
                        where: {
                            communityId,
                            userId: currentUserId,
                            status: 'approved'
                        }
                    }),
                    CommunityAdmin.findOne({
                        where: {
                            communityId,
                            userId: currentUserId,
                            isActive: true
                        }
                    }),
                    CommunityMember.findOne({
                        where: {
                            communityId,
                            userId: currentUserId,
                            status: 'blocked'
                        }
                    })
                ]);

                if (isBlocked) {
                    throw new Error('You are blocked from this community');
                }

                if (!membership && !isAdmin) {
                    throw new Error('This community is private. You must be a member to see its content.');
                }
            }
        }

        const offset = (page - 1) * limit;

        const posts = await Post.findAndCountAll({
            where: {
                communityId,
                isDeleted: false,
                approvalStatus: 'approved'
            },
            include: [
                { model: User, as: 'author', attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'] },
                { model: Reaction, as: 'reactions', where: { isDeleted: false }, required: false, attributes: ['type', 'userId'] }
            ],
            order: [['created_at', 'DESC']],
            limit, offset
        });

        const isMember = currentUserId ? (
            community.creatorId === currentUserId ||
            !!(await CommunityMember.findOne({ where: { communityId, userId: currentUserId, status: 'active' } })) ||
            !!(await CommunityRequest.findOne({ where: { communityId, userId: currentUserId, status: 'approved' } }))
        ) : false;

        const processedPosts = this._processPostsForFeed(
            posts.rows,
            currentUserId,
            isMember ? [communityId] : []
        );

        return {
            data: processedPosts,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: posts.count,
                pages: Math.ceil(posts.count / limit)
            }
        };
    }

    async getUserReactions(userId, page = 1, limit = 10) {
        const offset = (page - 1) * limit;
        return await Reaction.findAndCountAll({
            where: { userId, isDeleted: false },
            include: [
                { model: User, as: 'user', attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'] },
                {
                    model: Post, as: 'post', attributes: ['id', 'content'], where: { isDeleted: false }, required: true,
                    include: [{ model: User, as: 'author', attributes: ['id', 'firstName', 'lastName'] }]
                }
            ],
            order: [['created_at', 'DESC']],
            limit, offset
        });
    }


}

export default new PostService();