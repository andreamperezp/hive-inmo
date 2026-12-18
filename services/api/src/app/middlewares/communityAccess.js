import dbManager from '../../database/manager.js';

const { CommunityMember, Post, Comment } = dbManager.models;

/**
 * Middleware para verificar que el usuario no esté bloqueado en la comunidad
 */
export const checkCommunityAccess = async (req, res, next) => {
    try {
        const userId = req.user.userId;
        let communityId = req.body.communityId || req.params.communityId;

        // Si no hay communityId directo, obtenerlo del post o comentario
        if (!communityId && req.params.id) {
            // Intentar obtener de post
            const post = await Post.findByPk(req.params.id, {
                attributes: ['communityId']
            });
            
            if (post?.communityId) {
                communityId = post.communityId;
            } else {
                // Intentar obtener de comentario
                const comment = await Comment.findByPk(req.params.id, {
                    include: [{
                        model: Post,
                        as: 'post',
                        attributes: ['communityId']
                    }]
                });
                communityId = comment?.post?.communityId;
            }
        }

        // Si no hay comunidad, permitir (post público)
        if (!communityId) {
            return next();
        }

        // Verificar si el usuario tiene membresía en la comunidad
        const membership = await CommunityMember.findOne({
            where: {
                communityId,
                userId
            }
        });

        // Solo validar bloqueo si el usuario ES miembro
        if (membership && membership.status === 'blocked') {
            return res.status(403).json({
                error: 'Forbidden',
                message: 'You are blocked from this community'
            });
        }

        next();
    } catch (error) {
        console.error('Community access check error:', error);
        next(); // En caso de error, permitir continuar
    }
};