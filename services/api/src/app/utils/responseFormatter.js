/**
 * Formatear respuesta estándar de post
 */
export const formatPostResponse = (post, user, reactions = [], userReaction = null, comments = [], isMember = false, communityName = null) => {
    const reactionCounts = reactions.reduce((acc, reaction) => {
        acc[reaction.type] = (acc[reaction.type] || 0) + 1;
        return acc;
    }, { like: 0, love: 0, laugh: 0, angry: 0, sad: 0 });

    const response = {
        id: post.id,
        userId: post.userId,
        communityId: post.communityId || null,
        statusMember: !!isMember,
        content: post.content,
        mediaUrl: post.mediaUrl,
        visibility: post.visibility,
        isDeleted: post.isDeleted,
        created_at: post.created_at,
        updated_at: post.updated_at,
        author: {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            avatarUrl: user.avatarUrl,
            isVerified: (user.approvalStatus || 'approved') === 'approved',
            occupation: user.occupation || null
        },
        reactions: reactions,
        type: 'post',
        userReaction: userReaction ? userReaction.type : null,
        reactionCounts,
        comments: comments
    };

    if (post.linkPreviewUrl) {
        response.linkPreview = {
            url: post.linkPreviewUrl,
            title: post.linkPreviewTitle,
            description: post.linkPreviewDescription,
            image: post.linkPreviewImage,
            favicon: post.linkPreviewFavicon,
            domain: post.linkPreviewDomain
        };
    }

    return response;
};

/**
 * Formatear respuesta estándar de comentario
 */
export const formatCommentResponse = (comment, user, reactions = [], userReaction = null) => {
    const reactionCounts = reactions.reduce((acc, reaction) => {
        acc[reaction.type] = (acc[reaction.type] || 0) + 1;
        return acc;
    }, { like: 0, love: 0, laugh: 0, angry: 0, sad: 0 });

    return {
        id: comment.id,
        postId: comment.postId || null,
        shareId: comment.shareId || null,
        userId: comment.userId,
        content: comment.content,
        isDeleted: comment.isDeleted,
        created_at: comment.created_at,
        updated_at: comment.updated_at,
        author: {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            avatarUrl: user.avatarUrl,
            isVerified: (user.approvalStatus || 'approved') === 'approved',
            occupation: user.occupation || null
        },
        userReaction: userReaction ? userReaction.type : null,
        reactionCounts,
        replies: []
    };
};

/**
 * Formatear respuesta estándar de reply
 */
export const formatReplyResponse = (reply, user, reactions = [], userReaction = null) => {
    const reactionCounts = reactions.reduce((acc, reaction) => {
        acc[reaction.type] = (acc[reaction.type] || 0) + 1;
        return acc;
    }, { like: 0, love: 0, laugh: 0, angry: 0, sad: 0 });

    return {
        id: reply.id,
        commentId: reply.commentId,
        userId: reply.userId,
        content: reply.content,
        isDeleted: reply.isDeleted,
        created_at: reply.created_at,
        updated_at: reply.updated_at,
        author: {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            avatarUrl: user.avatarUrl,
            isVerified: (user.approvalStatus || 'approved') === 'approved',
            occupation: user.occupation || null
        },
        userReaction: userReaction ? userReaction.type : null,
        reactionCounts,
        reactions: reactions || []
    };
};

/**
 * Formatear respuesta estándar de usuario
 */
export const formatUserResponse = (user, role, businessProfile = null, subscription = null) => {
    const baseUser = {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
        isVerified: (user.approvalStatus || 'approved') === 'approved',
        occupation: user.occupation || null,
        bannerUrl: user.bannerUrl,
        roleKey: role.key,
        emailVerified: user.emailVerified,
        isActive: user.isActive,
        approvalStatus: user.approvalStatus || 'approved'
    };

    let profile = {};

    if (role.key === 'persona') {
        // Para personas: datos de User
        profile = {
            province: user.province,
            city: user.city,
            industry: user.industry,
            company: user.company,
            industrialSectors: user.industrialSectors,
            bio: user.bio,
            linkedinUrl: user.linkedinUrl,
            websiteUrl: user.websiteUrl
        };
    } else if (businessProfile) {
        // Para empresas/parques: datos de BusinessProfile
        profile = {
            representative: businessProfile.representative,
            province: businessProfile.province,
            locality: businessProfile.locality,
            address: businessProfile.address,
            industry: businessProfile.industry,
            industrialSectors: businessProfile.industrialSectors,
            employeesCount: businessProfile.employeesCount,
            websiteUrl: businessProfile.websiteUrl,
            linkedinUrl: businessProfile.linkedinUrl,
            statuteUrl: businessProfile.statuteUrl,
            bio: user.bio
        };
    } else {
        profile = {
            bio: user.bio
        };
    }

    return {
        ...baseUser,
        profile,
        planKey: user.planActual || 'free',
        subscription: subscription ? {
            status: subscription.status,
            startDate: subscription.startDate,
            endDate: subscription.endDate
        } : null
    };
};

/**
 * Formatear respuesta de registro
 */
export const formatRegisterResponse = (user, role) => {
    return {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        roleKey: role.key,
        emailVerified: user.emailVerified
    };
};

/**
 * Formatear respuesta de share
 */
export const formatShareResponse = (share, user, post, postAuthor, reactions = [], userReaction = null) => {
    const reactionCounts = reactions.reduce((acc, reaction) => {
        acc[reaction.type] = (acc[reaction.type] || 0) + 1;
        return acc;
    }, { like: 0, love: 0, laugh: 0, angry: 0, sad: 0 });

    const response = {
        id: share.id,
        userId: share.userId,
        communityId: null,
        content: share.content || post.content,
        mediaUrl: null,
        visibility: share.visibility,
        isDeleted: false,
        created_at: share.created_at,
        updated_at: share.updated_at,
        author: {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            avatarUrl: user.avatarUrl,
            isVerified: (user.approvalStatus || 'approved') === 'approved',
            occupation: user.occupation || null
        },
        reactions: reactions,
        type: 'share',
        userReaction: userReaction ? userReaction.type : null,
        reactionCounts,
        comments: [],
        sharedPost: {
            id: post.id,
            communityId: post.communityId || null,
            communityName: post.community?.name || null,
            content: post.content,
            mediaUrl: post.mediaUrl,
            created_at: post.created_at,
            author: {
                id: postAuthor.id,
                firstName: postAuthor.firstName,
                lastName: postAuthor.lastName,
                avatarUrl: postAuthor.avatarUrl,
                isVerified: (postAuthor.approvalStatus || 'approved') === 'approved',
                occupation: postAuthor.occupation || null
            }
        }
    };

    if (share.linkPreviewUrl) {
        response.linkPreview = {
            url: share.linkPreviewUrl,
            title: share.linkPreviewTitle,
            description: share.linkPreviewDescription,
            image: share.linkPreviewImage,
            favicon: share.linkPreviewFavicon,
            domain: share.linkPreviewDomain
        };
    }

    if (post.linkPreviewUrl) {
        response.sharedPost.linkPreview = {
            url: post.linkPreviewUrl,
            title: post.linkPreviewTitle,
            description: post.linkPreviewDescription,
            image: post.linkPreviewImage,
            favicon: post.linkPreviewFavicon,
            domain: post.linkPreviewDomain
        };
    }

    return response;
};

/**
 * Formatear respuesta de comunidad - Estructura consistente
 */
export const formatCommunityResponse = (community, creator, participantsCount = null) => {
    const formatCreatorName = (user) => {
        if (!user) {
            return {
                id: null,
                firstName: 'Usuario',
                lastName: 'Desconocido',
                displayName: 'Usuario Desconocido',
                avatarUrl: null,
                role: { key: 'unknown' },
                plan: 'Free',
                keyPlan: 'free'
            };
        }

        const roleKey = user.role?.key || 'unknown';
        const planKey = user.planActual || 'free';
        const planDisplayName = planKey.charAt(0).toUpperCase() + planKey.slice(1);

        if (roleKey === 'persona') {
            return {
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                displayName: `${user.firstName} ${user.lastName}`.trim(),
                avatarUrl: user.avatarUrl,
                isVerified: (user.approvalStatus || 'approved') === 'approved',
                occupation: user.occupation || null,
                role: { key: roleKey },
                plan: planDisplayName,
                keyPlan: planKey
            };
        } else {
            return {
                id: user.id,
                firstName: user.businessProfile?.representative || user.firstName,
                lastName: null,
                displayName: user.businessProfile?.representative || user.firstName || 'Sin nombre',
                avatarUrl: user.avatarUrl,
                isVerified: (user.approvalStatus || 'approved') === 'approved',
                occupation: user.occupation || null,
                role: { key: roleKey },
                plan: planDisplayName,
                keyPlan: planKey
            };
        }
    };

    const response = {
        id: community.id,
        name: community.name,
        bio: community.bio,
        sector: community.sector,
        avatarUrl: community.avatarUrl,
        bannerUrl: community.bannerUrl,
        isActive: community.isActive,
        visibility: community.visibility,
        created_at: community.created_at,
        updated_at: community.updated_at,
        creator: formatCreatorName(creator)
    };

    if (participantsCount !== null) {
        response.participantsCount = participantsCount;
    }

    return response;
};

/**
 * Formatear respuesta de solicitud de comunidad - Estructura consistente
 */
export const formatCommunityRequestResponse = (request, user, community = null) => {
    const formatUserForRequest = (user) => {
        if (!user) {
            return {
                id: null,
                firstName: 'Usuario',
                lastName: 'Desconocido',
                displayName: 'Usuario Desconocido',
                avatarUrl: null,
                email: null,
                phone: null,
                industry: null,
                role: { key: 'unknown' }
            };
        }

        const roleKey = user.role?.key || 'unknown';

        if (roleKey === 'persona') {
            return {
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                displayName: `${user.firstName} ${user.lastName}`.trim(),
                avatarUrl: user.avatarUrl,
                isVerified: (user.approvalStatus || 'approved') === 'approved',
                occupation: user.occupation || null,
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
                isVerified: (user.approvalStatus || 'approved') === 'approved',
                occupation: user.occupation || null,
                email: user.email,
                phone: user.phone,
                industry: user.businessProfile?.industry || user.industry,
                company: user.firstName,
                role: { key: roleKey }
            };
        }
    };

    return {
        id: request.id,
        communityId: request.communityId,
        userId: request.userId,
        message: request.message,
        status: request.status,
        created_at: request.created_at,
        updated_at: request.updated_at,
        author: formatUserForRequest(user),
        ...(community && {
            community: {
                id: community.id,
                name: community.name,
                avatarUrl: community.avatarUrl
            }
        })
    };
};

/**
 * Formatear respuesta de solicitud de contacto
 */
export const formatContactRequestResponse = (request) => {
    const formatUserForRequest = (user) => {
        const baseUser = {
            id: user.id,
            avatarUrl: user.avatarUrl,
            isVerified: (user.approvalStatus || 'approved') === 'approved',
            occupation: user.occupation || null,
            bannerUrl: user.bannerUrl,
            role: { key: user.role?.key }
        };

        if (user.role?.key === 'persona') {
            return {
                ...baseUser,
                firstName: user.firstName,
                lastName: user.lastName,
                displayName: `${user.firstName} ${user.lastName}`.trim()
            };
        } else {
            return {
                ...baseUser,
                firstName: user.businessProfile?.representative || user.firstName,
                lastName: null,
                displayName: user.businessProfile?.representative || user.firstName || 'Sin nombre'
            };
        }
    };

    return {
        id: request.id,
        senderId: request.senderId,
        receiverId: request.receiverId,
        message: request.message,
        status: request.status,
        created_at: request.created_at,
        updated_at: request.updated_at,
        sender: formatUserForRequest(request.sender),
        receiver: formatUserForRequest(request.receiver)
    };
};

/**
 * Formatear respuesta de usuario para contactos
 */
export const formatContactUserResponse = (user) => {
    if (user.get) {
        const plainUser = user.get({ plain: true });

        return {
            id: plainUser.id,
            firstName: plainUser.firstName,
            lastName: plainUser.lastName,
            avatarUrl: plainUser.avatarUrl,
            isVerified: (plainUser.approvalStatus || 'approved') === 'approved',
            occupation: plainUser.occupation || null,
            bannerUrl: plainUser.bannerUrl,
            bio: plainUser.bio, // Bio siempre desde User
            province: plainUser.province,
            city: plainUser.city,
            industry: plainUser.industry,
            company: plainUser.company,
            industrialSectors: plainUser.industrialSectors,
            phone: plainUser.phone,
            emailVerified: plainUser.emailVerified,
            email: plainUser.email,
            direccion: plainUser.businessProfile?.address || null,
            role: { key: plainUser.role?.key }
        };
    }

    return {
        id: user.id,
        firstName: user.firstName || user.first_name,
        lastName: user.lastName || user.last_name,
        avatarUrl: user.avatarUrl || user.avatar_url,
        bannerUrl: user.bannerUrl || user.banner_url,
        bio: user.bio,
        province: user.province,
        city: user.city,
        industry: user.industry,
        company: user.company,
        industrialSectors: user.industrialSectors || user.industrial_sectors,
        phone: user.phone,
        emailVerified: user.emailVerified || user.email_verified,
        email: user.email,
        direccion: user.address || null,
        role: { key: user.role?.key || user.role_key },
        displayName: user.role?.key === 'persona'
            ? `${user.firstName || user.first_name} ${user.lastName || user.last_name}`.trim()
            : user.representative || user.firstName || user.first_name || 'Sin nombre'
    };
};

/**
 * Formatear respuesta de feed - Estructura unificada para posts y shares
 */
export const formatFeedItemResponse = (item, currentUserId = null, communityName = null, isMember = false) => {
    if (item.type === 'share') {
        return item;
    }

    const plainItem = item.get ? item.get({ plain: true }) : item;
    const userReaction = currentUserId ? plainItem.reactions?.find(r => r.userId === currentUserId) : null;
    const reactionCounts = plainItem.reactions?.reduce((acc, r) => {
        acc[r.type] = (acc[r.type] || 0) + 1;
        return acc;
    }, { like: 0, love: 0, laugh: 0, angry: 0, sad: 0 }) || { like: 0, love: 0, laugh: 0, angry: 0, sad: 0 };

    const response = {
        id: plainItem.id,
        userId: plainItem.userId,
        communityId: plainItem.communityId || null,
        communityName: communityName || null,
        statusMember: !!isMember,
        content: plainItem.content,
        mediaUrl: plainItem.mediaUrl,
        visibility: plainItem.visibility,
        isDeleted: plainItem.isDeleted,
        created_at: plainItem.created_at,
        updated_at: plainItem.updated_at,
        author: {
            id: plainItem.author.id,
            firstName: plainItem.author.firstName,
            lastName: plainItem.author.lastName,
            avatarUrl: plainItem.author.avatarUrl,
            isVerified: (plainItem.author.approvalStatus || 'approved') === 'approved',
            occupation: plainItem.author.occupation || null
        },
        reactions: plainItem.reactions || [],
        type: 'post',
        userReaction: userReaction ? userReaction.type : null,
        reactionCounts,
        comments: []
    };

    if (plainItem.linkPreviewUrl) {
        response.linkPreview = {
            url: plainItem.linkPreviewUrl,
            title: plainItem.linkPreviewTitle,
            description: plainItem.linkPreviewDescription,
            image: plainItem.linkPreviewImage,
            favicon: plainItem.linkPreviewFavicon,
            domain: plainItem.linkPreviewDomain
        };
    }

    return response;
};