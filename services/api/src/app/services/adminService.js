import dbManager from '../../database/manager.js';
import { Op } from 'sequelize';

// Obtener modelos del Database Manager
const { User, Role, BusinessProfile, Post, Comment, Reaction, Share, ModerationAction, RefreshToken, UserSubscription, SubscriptionPlan } = dbManager.models;
const { sequelize } = dbManager;

class AdminService {
    /**
     * Listar todos los usuarios con filtros y paginación
     */
    async getAllUsers(page = 1, limit = 10, filters = {}) {
        const offset = (page - 1) * limit;
        const whereClause = {};

        // Filtros
        if (filters.role) {
            const role = await Role.findOne({ where: { key: filters.role } });
            if (role) whereClause.roleId = role.id;
        }

        if (filters.status) {
            if (filters.status === 'active') {
                whereClause.isActive = true;
                whereClause.isDeleted = false;
            } else if (filters.status === 'inactive') {
                whereClause.isActive = false;
            } else if (filters.status === 'deleted') {
                whereClause.isDeleted = true;
            }
        }

        if (filters.emailVerified !== undefined) {
            whereClause.emailVerified = filters.emailVerified === 'true';
        }

        if (filters.search) {
            whereClause[Op.or] = [
                { firstName: { [Op.iLike]: `%${filters.search}%` } },
                { lastName: { [Op.iLike]: `%${filters.search}%` } },
                { email: { [Op.iLike]: `%${filters.search}%` } }
            ];
        }

        const { count, rows } = await User.scope('includeDeleted').findAndCountAll({
            where: whereClause,
            include: [
                {
                    model: Role,
                    as: 'role',
                    attributes: ['id', 'key', 'name']
                },
                {
                    model: BusinessProfile,
                    as: 'businessProfile',
                    required: false,
                    attributes: ['businessName', 'representative', 'province', 'locality']
                }
            ],
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['created_at', 'DESC']],
            distinct: true
        });

        return {
            data: rows.map(user => this._formatAdminUserResponse(user)),
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: count,
                pages: Math.ceil(count / limit)
            }
        };
    }

    /**
     * Obtener detalles completos de un usuario
     */
    async getUserDetails(userId) {
        const [user, sessionInfo, moderationStats] = await Promise.all([
            User.scope('includeDeleted').findByPk(userId, {
                include: [
                    {
                        model: Role,
                        as: 'role',
                        attributes: ['id', 'key', 'name']
                    },
                    {
                        model: BusinessProfile,
                        as: 'businessProfile',
                        required: false
                    }
                ]
            }),
            this._getUserSessionInfo(userId),
            this._getUserModerationStats(userId)
        ]);

        if (!user) {
            throw new Error('User not found');
        }

        return this._formatDetailedUserResponse(user, sessionInfo, moderationStats);
    }

    /**
     * Activar/Desactivar usuario
     */
    async toggleUserStatus(userId, isActive, adminId) {
        const user = await User.scope('includeDeleted').findByPk(userId);

        if (!user) {
            throw new Error('User not found');
        }

        if (user.isDeleted) {
            throw new Error('Cannot modify deleted user');
        }

        const transaction = await sequelize.transaction();

        try {
            // Actualizar estado del usuario
            await user.update({ isActive }, { transaction });

            // Si se desactiva el usuario, solo revocar sesiones (NO privatizar posts)
            if (!isActive) {
                await RefreshToken.update(
                    { isRevoked: true },
                    {
                        where: { userId, isRevoked: false },
                        transaction
                    }
                );
            }

            // Registrar acción de moderación
            await ModerationAction.create({
                adminId,
                targetType: 'user',
                targetId: userId,
                action: isActive ? 'approve' : 'suspend',
                reason: `User ${isActive ? 'activated' : 'deactivated'} by admin`
            }, { transaction });

            // Enviar email si se desactiva la cuenta
            if (!isActive) {
                try {
                    const { default: emailService } = await import('./emailService.js');
                    const admin = await User.findByPk(adminId, { attributes: ['firstName', 'lastName'] });
                    const adminName = `${admin.firstName} ${admin.lastName}`.trim() || 'Administrador';

                    await emailService.sendAccountBlocked(
                        user.email,
                        user.firstName || user.email,
                        'Tu cuenta ha sido suspendida por incumplimiento de las políticas de la plataforma',
                        adminName
                    );
                } catch (error) {
                    console.error('Error sending account blocked email:', error);
                }
            }

            await transaction.commit();

            return {
                message: `User ${isActive ? 'activated' : 'deactivated'} successfully`,
                userId,
                isActive,
                sessionsRevoked: !isActive
            };
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    /**
     * Eliminar usuario (soft delete) - Cascada completa de todas las acciones
     */
    async deleteUser(userId, adminId) {
        const user = await User.scope('includeDeleted').findByPk(userId);

        if (!user) {
            throw new Error('User not found');
        }

        if (user.isDeleted) {
            throw new Error('User already deleted');
        }

        const transaction = await sequelize.transaction();

        try {
            // Obtener modelos adicionales
            const { Reply, ReplyReaction, Contact, ContactRequest, Community, CommunityMember, CommunityRequest } = dbManager.models;

            // 1. Marcar usuario como eliminado e inactivo
            await user.update({
                isDeleted: true,
                isActive: false
            }, { transaction });

            // 2. Eliminar posts del usuario (soft delete)
            await Post.update(
                { isDeleted: true },
                {
                    where: { userId, isDeleted: false },
                    transaction,
                    validate: false
                }
            );

            // 3. Eliminar comentarios del usuario (soft delete)
            await Comment.update(
                { isDeleted: true },
                {
                    where: { userId, isDeleted: false },
                    transaction,
                    validate: false
                }
            );

            // 4. Eliminar replies del usuario (soft delete)
            await Reply.update(
                { isDeleted: true },
                {
                    where: { userId, isDeleted: false },
                    transaction,
                    validate: false
                }
            );

            // 5. Eliminar shares del usuario (soft delete)
            await Share.update(
                { isDeleted: true },
                {
                    where: { userId, isDeleted: false },
                    transaction,
                    validate: false
                }
            );

            // 6. Eliminar reacciones del usuario (hard delete)
            await Reaction.destroy({
                where: { userId },
                transaction
            });

            // 7. Eliminar reacciones de replies del usuario (hard delete)
            await ReplyReaction.destroy({
                where: { userId },
                transaction
            });

            // 8. Desactivar comunidades creadas por el usuario
            await Community.update(
                { isActive: false },
                {
                    where: { creatorId: userId, isActive: true },
                    transaction,
                    validate: false
                }
            );

            // 9. Eliminar membresías de comunidades (hard delete)
            await CommunityMember.destroy({
                where: { userId },
                transaction
            });

            // 10. Eliminar solicitudes de comunidad (hard delete)
            await CommunityRequest.destroy({
                where: { userId },
                transaction
            });

            // 11. Eliminar contactos establecidos (hard delete)
            await Contact.destroy({
                where: {
                    [Op.or]: [
                        { userId },
                        { contactId: userId }
                    ]
                },
                transaction
            });

            // 12. Eliminar solicitudes de contacto (hard delete)
            await ContactRequest.destroy({
                where: {
                    [Op.or]: [
                        { senderId: userId },
                        { receiverId: userId }
                    ]
                },
                transaction
            });

            // 13. Forzar deslogeo - revocar todas las sesiones
            await RefreshToken.update(
                { isRevoked: true },
                {
                    where: { userId, isRevoked: false },
                    transaction
                }
            );

            // 14. Registrar acción de moderación
            await ModerationAction.create({
                adminId,
                targetType: 'user',
                targetId: userId,
                action: 'delete',
                reason: 'User deleted by admin - Full cascade applied'
            }, { transaction });

            // 15. Enviar email de notificación
            try {
                const { default: emailService } = await import('./emailService.js');
                const admin = await User.findByPk(adminId, { attributes: ['firstName', 'lastName'] });
                const adminName = `${admin.firstName} ${admin.lastName}`.trim() || 'Administrador';

                await emailService.sendAccountDeleted(
                    user.email,
                    user.firstName || user.email,
                    'Tu cuenta ha sido eliminada por incumplimiento de las políticas de la plataforma',
                    adminName
                );
            } catch (error) {
                console.error('Error sending account deleted email:', error);
            }

            await transaction.commit();

            return {
                message: 'User deleted successfully with full cascade',
                userId,
                cascadeApplied: {
                    posts: 'deleted',
                    comments: 'deleted',
                    replies: 'deleted',
                    shares: 'deleted',
                    reactions: 'deleted',
                    replyReactions: 'deleted',
                    communities: 'deleted',
                    communityMembers: 'deleted',
                    communityRequests: 'deleted',
                    contacts: 'deleted',
                    contactRequests: 'deleted',
                    sessions: 'revoked'
                }
            };
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    /**
     * Verificar email de usuario manualmente
     */
    async verifyUserEmail(userId, adminId) {
        const user = await User.scope('includeDeleted').findByPk(userId);

        if (!user) {
            throw new Error('User not found');
        }

        if (user.emailVerified) {
            throw new Error('Email already verified');
        }

        await user.update({ emailVerified: true });

        await ModerationAction.create({
            adminId,
            targetType: 'user',
            targetId: userId,
            action: 'approve',
            reason: 'Email verified manually by admin'
        });

        return {
            message: 'Email verified successfully',
            userId,
            emailVerified: true
        };
    }

    /**
     * Cambiar rol de usuario
     */
    async changeUserRole(userId, newRoleKey, adminId) {
        const [user, newRole] = await Promise.all([
            User.findByPk(userId),
            Role.findOne({ where: { key: newRoleKey } })
        ]);

        if (!user) {
            throw new Error('User not found');
        }

        if (!newRole) {
            throw new Error('Invalid role');
        }

        if (user.isDeleted) {
            throw new Error('Cannot modify deleted user');
        }

        const transaction = await sequelize.transaction();

        try {
            await user.update({ roleId: newRole.id }, { transaction });

            // Registrar acción de moderación
            await ModerationAction.create({
                adminId,
                targetType: 'user',
                targetId: userId,
                action: 'role_change',
                reason: `Role changed to ${newRole.key} by admin`
            }, { transaction });

            await transaction.commit();

            return {
                message: 'User role updated successfully',
                userId,
                newRole: newRole.key
            };
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    /**
     * Cambiar plan de usuario
     */
    async changeUserPlan(userId, newPlan, adminId) {
        const user = await User.findByPk(userId);

        if (!user) {
            throw new Error('User not found');
        }

        if (user.isDeleted) {
            throw new Error('Cannot modify deleted user');
        }

        const validPlans = ['free', 'basic', 'full'];
        if (!validPlans.includes(newPlan)) {
            throw new Error('Invalid plan');
        }

        const transaction = await sequelize.transaction();

        try {
            // Obtener el plan de suscripción
            const plan = await SubscriptionPlan.findOne({ where: { key: newPlan } });
            if (!plan) {
                throw new Error('Subscription plan not found');
            }

            // Actualizar campo planActual del usuario
            await user.update({
                planActual: newPlan,
                planPaymentDate: new Date()
            }, { transaction });

            // Desactivar suscripciones anteriores
            await UserSubscription.update(
                { status: 'cancelled' },
                {
                    where: {
                        userId,
                        status: { [Op.in]: ['active', 'pending'] }
                    },
                    transaction
                }
            );

            // Crear nueva suscripción activa
            const startDate = new Date();
            const endDate = new Date(startDate);
            endDate.setDate(endDate.getDate() + plan.durationDays);

            const subscription = await UserSubscription.create({
                userId,
                planId: plan.id,
                status: 'active',
                startDate,
                endDate
            }, { transaction });

            // Registrar pago administrativo con precio $0
            const { Payment } = dbManager.models;
            await Payment.create({
                userId,
                paymentType: 'subscription',
                referenceId: subscription.id,
                amount: 0,
                currency: plan.currency,
                paymentMethod: 'checkout',
                status: 'approved',
                metadata: {
                    assignedBy: adminId,
                    reason: 'Admin plan assignment',
                    isAdminAssignment: true
                }
            }, { transaction });

            // Registrar acción de moderación
            await ModerationAction.create({
                adminId,
                targetType: 'user',
                targetId: userId,
                action: 'profile_update',
                reason: `Plan changed to ${newPlan} by admin`
            }, { transaction });

            await transaction.commit();

            return {
                message: 'User plan updated successfully',
                userId,
                newPlan,
                planName: plan.name,
                planPaymentDate: startDate
            };
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    /**
     * Editar cualquier campo de perfil de usuario
     */
    async updateUserProfile(userId, updateData, adminId) {
        const user = await User.scope('includeDeleted').findByPk(userId, {
            include: [{
                model: BusinessProfile,
                as: 'businessProfile',
                required: false
            }]
        });

        if (!user) {
            throw new Error('User not found');
        }

        if (user.isDeleted) {
            throw new Error('Cannot modify deleted user');
        }

        const transaction = await sequelize.transaction();

        try {
            // Campos de usuario
            const userFields = ['firstName', 'lastName', 'phone', 'avatarUrl', 'bannerUrl',
                'bio', 'province', 'city', 'industry', 'company', 'industrialSectors'];

            const userUpdates = {};
            userFields.forEach(field => {
                if (updateData[field] !== undefined) {
                    userUpdates[field] = updateData[field];
                }
            });

            if (Object.keys(userUpdates).length > 0) {
                await user.update(userUpdates, { transaction });
            }

            // Campos de perfil de negocio
            if (user.businessProfile && updateData.businessProfile) {
                const businessFields = ['businessName', 'representative', 'locality',
                    'address', 'employeesCount', 'websiteUrl', 'linkedinUrl', 'statuteUrl'];

                const businessUpdates = {};
                businessFields.forEach(field => {
                    if (updateData.businessProfile[field] !== undefined) {
                        businessUpdates[field] = updateData.businessProfile[field];
                    }
                });

                if (Object.keys(businessUpdates).length > 0) {
                    await user.businessProfile.update(businessUpdates, { transaction });
                }
            }

            // Registrar acción de moderación
            await ModerationAction.create({
                adminId,
                targetType: 'user',
                targetId: userId,
                action: 'profile_update',
                reason: 'Admin profile update'
            }, { transaction });

            await transaction.commit();

            return {
                message: 'User profile updated successfully',
                userId
            };
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    /**
     * Forzar cierre de todas las sesiones de un usuario
     */
    async forceLogout(userId, adminId) {
        const user = await User.findByPk(userId);

        if (!user) {
            throw new Error('User not found');
        }

        if (user.isDeleted) {
            throw new Error('Cannot logout deleted user');
        }

        const transaction = await sequelize.transaction();

        try {
            // Revocar todos los refresh tokens del usuario
            const revokedCount = await RefreshToken.update(
                { isRevoked: true },
                {
                    where: { userId, isRevoked: false },
                    transaction
                }
            );

            // Registrar acción de moderación
            await ModerationAction.create({
                adminId,
                targetType: 'user',
                targetId: userId,
                action: 'force_logout',
                reason: 'Admin forced logout'
            }, { transaction });

            await transaction.commit();

            return {
                message: 'User sessions terminated successfully',
                userId,
                sessionsRevoked: revokedCount[0] || 0
            };
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    /**
     * Moderar post o share - editar contenido, ocultar o eliminar
     */
    async moderatePost(itemId, adminId, moderationData) {
        const { action, content, reason } = moderationData;

        // Buscar en posts y shares
        const [post, share] = await Promise.all([
            Post.findByPk(itemId, {
                include: [{
                    model: User,
                    as: 'author',
                    attributes: ['id', 'firstName', 'lastName', 'email']
                }]
            }),
            Share.findByPk(itemId, {
                include: [{
                    model: User,
                    as: 'user',
                    attributes: ['id', 'firstName', 'lastName', 'email']
                }]
            })
        ]);

        const item = post || share;
        const itemType = post ? 'post' : 'share';
        const author = post ? post.author : share?.user;

        if (!item) {
            throw new Error('Post or share not found');
        }

        if (item.isDeleted) {
            throw new Error(`${itemType} already deleted`);
        }

        const transaction = await sequelize.transaction();

        try {
            let moderationAction;
            let itemUpdates = {};
            let notificationMessage = '';

            switch (action) {
                case 'edit':
                    if (!content) {
                        throw new Error('Content is required for edit action');
                    }
                    itemUpdates.content = content;
                    moderationAction = 'edit';
                    notificationMessage = `Tu ${itemType === 'post' ? 'publicación' : 'compartido'} ha sido editado por moderación. Razón: ${reason || 'Contenido inapropiado'}`;
                    break;

                case 'hide':
                    if (itemType === 'post') {
                        itemUpdates.visibility = 'private';
                    }
                    moderationAction = 'hide';
                    notificationMessage = `Tu ${itemType === 'post' ? 'publicación' : 'compartido'} ha sido ocultado por moderación. Razón: ${reason || 'Contenido inapropiado'}`;
                    break;

                case 'delete':
                    itemUpdates.isDeleted = true;
                    moderationAction = 'delete';
                    notificationMessage = `Tu ${itemType === 'post' ? 'publicación' : 'compartido'} ha sido eliminado por moderación. Razón: ${reason || 'Contenido inapropiado'}`;
                    break;

                case 'approve':
                    if (itemType === 'post') {
                        itemUpdates.approval_status = 'approved';
                    }
                    moderationAction = 'approve';
                    notificationMessage = `Tu ${itemType === 'post' ? 'publicación' : 'compartido'} ha sido aprobado`;
                    break;

                case 'reject':
                    if (itemType === 'post') {
                        itemUpdates.approval_status = 'rejected';
                        itemUpdates.visibility = 'private';
                    }
                    moderationAction = 'reject';
                    notificationMessage = `Tu ${itemType === 'post' ? 'publicación' : 'compartido'} ha sido rechazado. Razón: ${reason || 'No cumple con las políticas'}`;
                    break;

                default:
                    throw new Error('Invalid moderation action');
            }

            // Actualizar item
            await item.update(itemUpdates, { transaction });

            // Registrar acción de moderación
            await ModerationAction.create({
                adminId,
                targetType: itemType,
                targetId: itemId,
                action: moderationAction,
                reason: reason || `${itemType} ${action} by admin`
            }, { transaction });

            // Enviar notificación al autor
            if (author) {
                await this._sendModerationNotification(
                    author.email,
                    author.firstName || 'Usuario',
                    notificationMessage,
                    transaction
                );
            }

            await transaction.commit();

            return {
                message: `${itemType} ${action} successfully`,
                itemId,
                itemType,
                action,
                reason: reason || `${itemType} ${action} by admin`
            };
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    /**
     * Enviar advertencia a usuario
     */
    async sendWarningNotification(userId, adminId, warningData) {
        const { type, content, img_moderation } = warningData;

        // Validar que el usuario existe
        const user = await User.findByPk(userId);
        if (!user) {
            throw new Error('User not found');
        }

        // Obtener datos del admin
        const admin = await User.findByPk(adminId, {
            attributes: ['id', 'firstName', 'lastName']
        });

        let imageUrl = null;

        // Subir imagen a S3 si se proporciona
        if (img_moderation) {
            const uploadToS3 = (await import('../middlewares/uploadToS3.js')).default;
            imageUrl = await uploadToS3('moderacion', img_moderation, `warning-${userId}-${Date.now()}`);
        }

        // Enviar email de advertencia
        const { default: emailService } = await import('../services/emailService.js');
        await emailService.sendWarningNotification(user.email, {
            userName: user.firstName || user.email,
            warningType: type,
            warningContent: content,
            imageUrl,
            adminName: `${admin.firstName} ${admin.lastName}`.trim() || 'Administrador'
        });

        // Registrar acción de moderación
        await ModerationAction.create({
            adminId,
            targetType: 'user',
            targetId: userId,
            action: 'warning_sent',
            reason: `Warning: ${type} - ${content}`,
            metadata: {
                warningType: type,
                warningContent: content,
                imageUrl
            }
        });

        return {
            userId,
            warningType: type,
            imageUrl,
            sentAt: new Date().toISOString()
        };
    }

    /**
     * Enviar notificación de moderación por email
     */
    async _sendModerationNotification(email, firstName, message, transaction) {
        try {
            // Importar dinámicamente el servicio de email
            const { default: emailService } = await import('../services/emailService.js');

            await emailService.sendModerationNotification({
                email,
                firstName,
                message
            });
        } catch (error) {
            console.error('Error sending moderation notification:', error);
            // No lanzar error para no afectar la transacción principal
        }
    }

    /**
     * Obtener usuarios con filtros avanzados
     */
    async getAllUsersForApproval(page = 1, limit = 10, filters = {}) {
        const where = { isDeleted: false };
        const include = [
            {
                model: Role,
                as: 'role',
                attributes: ['key', 'name']
            },
            {
                model: BusinessProfile,
                as: 'businessProfile',
                required: false
            },
            {
                model: UserSubscription,
                as: 'subscriptions',
                required: false,
                include: [{
                    model: SubscriptionPlan,
                    as: 'plan',
                    attributes: ['name', 'key', 'price']
                }],
                where: {
                    status: 'active'
                },
                separate: true,
                order: [['start_date', 'DESC']],
                limit: 1
            }
        ];

        // Aplicar filtros
        if (filters.status) {
            if (filters.status === 'active') {
                where.isActive = true;
            } else if (filters.status === 'inactive') {
                where.isActive = false;
            }
        }

        if (filters.role) {
            include[0].where = { key: filters.role };
        }

        if (filters.dateFrom || filters.dateTo) {
            where.created_at = {};
            if (filters.dateFrom) {
                where.created_at[Op.gte] = new Date(filters.dateFrom);
            }
            if (filters.dateTo) {
                where.created_at[Op.lte] = new Date(filters.dateTo + ' 23:59:59');
            }
        }

        if (filters.email) {
            where.email = { [Op.iLike]: `%${filters.email}%` };
        }

        // Traer todos los usuarios sin paginación inicial
        const { rows } = await User.findAndCountAll({
            where,
            include,
            order: [['created_at', 'DESC']],
            distinct: true
        });

        let allRows = rows;

        // Filtrar por búsqueda si se especifica
        if (filters.search) {
            const normalizedSearch = filters.search.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

            allRows = allRows.filter(user => {
                const firstName = (user.firstName || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                const lastName = (user.lastName || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                const email = (user.email || '').toLowerCase();
                const representative = (user.businessProfile?.representative || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                const fullName = `${firstName} ${lastName}`;

                return firstName.includes(normalizedSearch) ||
                    lastName.includes(normalizedSearch) ||
                    email.includes(normalizedSearch) ||
                    fullName.includes(normalizedSearch) ||
                    representative.includes(normalizedSearch);
            });
        }

        // Obtener estadísticas de moderación para cada usuario
        const usersWithStats = await Promise.all(
            allRows.map(async (user) => {
                const moderationStats = await this._getUserModerationStats(user.id);
                return this._formatApprovalUserResponse(user, moderationStats);
            })
        );

        // Filtrar por plan si se especifica
        let filteredUsers = usersWithStats;
        if (filters.plan) {
            filteredUsers = usersWithStats.filter(user => {
                return user.planInfo.planType === filters.plan;
            });
        }

        const total = filteredUsers.length;

        // Si hay parámetros de paginación, aplicarla
        if (page && limit) {
            const offset = (page - 1) * limit;
            const paginatedUsers = filteredUsers.slice(offset, offset + parseInt(limit));
            
            return {
                data: paginatedUsers,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / limit)
                }
            };
        }

        // Sin paginación, devolver todos
        return {
            data: filteredUsers,
            pagination: {
                page: 1,
                limit: total,
                total,
                pages: 1
            }
        };
    }

    /**
     * Obtener estadísticas de moderación de un usuario
     */
    async _getUserModerationStats(userId) {
        const [blockCount, warningCount, deleteCount] = await Promise.all([
            ModerationAction.count({
                where: {
                    targetId: userId,
                    targetType: 'user',
                    action: 'suspend'
                }
            }),
            ModerationAction.count({
                where: {
                    targetId: userId,
                    targetType: 'user',
                    action: 'warning_sent'
                }
            }),
            ModerationAction.count({
                where: {
                    targetId: userId,
                    targetType: 'user',
                    action: 'delete'
                }
            })
        ]);

        return {
            blockCount,
            warningCount,
            deleteCount
        };
    }

    /**
     * Formatear respuesta de usuario para aprobación
     */
    _formatApprovalUserResponse(user, moderationStats = { blockCount: 0, warningCount: 0, deleteCount: 0 }) {
        const plainUser = user.get ? user.get({ plain: true }) : user;
        const roleKey = plainUser.role?.key;
        const isBusinessOrPark = roleKey === 'empresa' || roleKey === 'parque_industrial';

        // Para empresa/parque: firstName = representative, lastName = null, company = businessName
        let firstName, lastName, company;
        if (isBusinessOrPark && plainUser.businessProfile) {
            firstName = plainUser.businessProfile.representative;
            lastName = null;
            company = plainUser.firstName || plainUser.first_name;
        } else {
            firstName = plainUser.firstName || plainUser.first_name;
            lastName = plainUser.lastName || plainUser.last_name;
            company = plainUser.company;
        }

        // Obtener información del plan desde la suscripción activa más reciente
        let planType = 'free';
        let planName = 'Gratuito';
        let planStatus = 'pagado';
        let planPaymentDate = null;
        
        if (plainUser.subscriptions && plainUser.subscriptions.length > 0) {
            const activeSub = plainUser.subscriptions[0];
            planType = activeSub.plan?.key || 'free';
            planName = activeSub.plan?.name || 'Gratuito';
            planPaymentDate = activeSub.startDate || activeSub.start_date || null;
        } else if (plainUser.planActual || plainUser.plan_actual) {
            planType = plainUser.planActual || plainUser.plan_actual || 'free';
            const planNames = { free: 'Gratuito', basic: 'Socio', full: 'Completo' };
            planName = planNames[planType] || 'Gratuito';
        }

        return {
            id: plainUser.id,
            key: roleKey,
            firstName,
            lastName,
            email: plainUser.email,
            phone: plainUser.phone,
            avatarUrl: plainUser.avatarUrl || plainUser.avatar_url,
            bannerUrl: plainUser.bannerUrl || plainUser.banner_url,
            bio: plainUser.bio,
            province: plainUser.province,
            city: plainUser.city,
            industry: plainUser.industry,
            company,
            industrialSectors: plainUser.industrialSectors || plainUser.industrial_sectors || [],
            linkedinUrl: plainUser.linkedinUrl || plainUser.linkedin_url,
            websiteUrl: plainUser.websiteUrl || plainUser.website_url,
            // Información del plan
            planInfo: {
                planType,
                planName,
                planStatus,
                planPaymentDate
            },
            moderationStats: {
                blockCount: moderationStats.blockCount,
                warningCount: moderationStats.warningCount,
                deleteCount: moderationStats.deleteCount
            },
            emailVerified: plainUser.emailVerified || plainUser.email_verified,
            isActive: plainUser.isActive || plainUser.is_active,
            isDeleted: plainUser.isDeleted || plainUser.is_deleted,
            createdAt: plainUser.createdAt || plainUser.created_at,
            updatedAt: plainUser.updatedAt || plainUser.updated_at
        };
    }

    /**
     * Obtener estadísticas de usuarios
     */
    async getUserStats() {
        const [totalUsers, activeUsers, inactiveUsers, deletedUsers, roleStats, verificationStats] = await Promise.all([
            User.scope('includeDeleted').count(),
            User.count({ where: { isActive: true, isDeleted: false } }),
            User.count({ where: { isActive: false, isDeleted: false } }),
            User.scope('includeDeleted').count({ where: { isDeleted: true } }),
            this._getRoleStats(),
            this._getVerificationStats()
        ]);

        return {
            total: totalUsers,
            active: activeUsers,
            inactive: inactiveUsers,
            deleted: deletedUsers,
            byRole: roleStats,
            verification: verificationStats
        };
    }

    /**
     * Estadísticas por rol
     */
    async _getRoleStats() {
        const stats = await User.findAll({
            attributes: [
                [sequelize.fn('COUNT', sequelize.col('User.id')), 'count']
            ],
            include: [{
                model: Role,
                as: 'role',
                attributes: ['key', 'name']
            }],
            where: { isDeleted: false },
            group: ['role.id', 'role.key', 'role.name'],
            raw: true
        });

        return stats.map(stat => ({
            role: stat['role.key'],
            name: stat['role.name'],
            count: parseInt(stat.count)
        }));
    }

    /**
     * Estadísticas de verificación
     */
    async _getVerificationStats() {
        const [verified, unverified] = await Promise.all([
            User.count({ where: { emailVerified: true, isDeleted: false } }),
            User.count({ where: { emailVerified: false, isDeleted: false } })
        ]);

        return {
            verified,
            unverified
        };
    }

    /**
     * Formatear respuesta de usuario para admin
     */
    _formatAdminUserResponse(user) {
        const plainUser = user.get ? user.get({ plain: true }) : user;

        return {
            id: plainUser.id,
            email: plainUser.email,
            firstName: plainUser.firstName,
            lastName: plainUser.lastName,
            phone: plainUser.phone,
            avatarUrl: plainUser.avatarUrl,
            isActive: plainUser.isActive,
            isDeleted: plainUser.isDeleted,
            emailVerified: plainUser.emailVerified,
            role: {
                key: plainUser.role?.key,
                name: plainUser.role?.name
            },
            businessProfile: plainUser.businessProfile ? {
                businessName: plainUser.businessProfile.businessName,
                representative: plainUser.businessProfile.representative,
                province: plainUser.businessProfile.province,
                locality: plainUser.businessProfile.locality
            } : null,
            created_at: plainUser.created_at,
            updated_at: plainUser.updated_at
        };
    }

    /**
     * Formatear respuesta detallada de usuario para admin
     */
    _formatDetailedUserResponse(user, sessionInfo = {}, moderationStats = {}) {
        const plainUser = user.get({ plain: true });

        return {
            // Información básica
            id: plainUser.id,
            email: plainUser.email,

            // Datos personales
            personalInfo: {
                firstName: plainUser.firstName,
                lastName: plainUser.lastName,
                phone: plainUser.phone,
                bio: plainUser.bio,
                avatarUrl: plainUser.avatarUrl,
                bannerUrl: plainUser.bannerUrl,
                linkedinUrl: plainUser.linkedinUrl,
                websiteUrl: plainUser.websiteUrl
            },

            // Ubicación y trabajo (para personas)
            locationWork: {
                province: plainUser.province,
                city: plainUser.city,
                industry: plainUser.industry,
                company: plainUser.company,
                industrialSectors: plainUser.industrialSectors || []
            },

            // Información del rol
            role: {
                id: plainUser.role?.id,
                key: plainUser.role?.key,
                name: plainUser.role?.name
            },

            // Perfil de negocio (si aplica)
            businessProfile: plainUser.businessProfile ? {
                businessName: plainUser.businessProfile.businessName,
                representative: plainUser.businessProfile.representative,
                province: plainUser.businessProfile.province,
                locality: plainUser.businessProfile.locality,
                address: plainUser.businessProfile.address,
                employeesCount: plainUser.businessProfile.employeesCount,
                websiteUrl: plainUser.businessProfile.websiteUrl,
                linkedinUrl: plainUser.businessProfile.linkedinUrl,
                statuteUrl: plainUser.businessProfile.statuteUrl,
                created_at: plainUser.businessProfile.created_at,
                updated_at: plainUser.businessProfile.updated_at
            } : null,

            // Estados del sistema
            systemStatus: {
                isActive: plainUser.isActive,
                isDeleted: plainUser.isDeleted,
                emailVerified: plainUser.emailVerified,
                isLoggedIn: sessionInfo.isLoggedIn || false,
                activeSessions: sessionInfo.activeSessions || 0,
                lastActivity: sessionInfo.lastActivity || null
            },

            // Estadísticas de moderación
            moderationStats: {
                blockCount: moderationStats.blockCount || 0,
                warningCount: moderationStats.warningCount || 0,
                deleteCount: moderationStats.deleteCount || 0
            },

            // Timestamps
            timestamps: {
                created_at: plainUser.created_at,
                updated_at: plainUser.updated_at
            }
        };
    }

    /**
     * Obtener información de sesión del usuario
     */
    async _getUserSessionInfo(userId) {
        try {
            // Contar refresh tokens activos (no revocados y no expirados)
            const activeTokens = await RefreshToken.count({
                where: {
                    userId,
                    isRevoked: false,
                    expiresAt: {
                        [Op.gt]: new Date()
                    }
                }
            });

            // Obtener el último refresh token para determinar última actividad
            const lastToken = await RefreshToken.findOne({
                where: {
                    userId,
                    isRevoked: false
                },
                order: [['updated_at', 'DESC']]
            });

            return {
                isLoggedIn: activeTokens > 0,
                activeSessions: activeTokens,
                lastActivity: lastToken ? lastToken.updated_at : null
            };
        } catch (error) {
            console.error('Error getting session info:', error);
            return {
                isLoggedIn: false,
                activeSessions: 0,
                lastActivity: null
            };
        }
    }

    // ===== GESTIÓN DE PUBLICACIONES =====

    /**
     * Listar todas las publicaciones con filtros
     */
    async getAllPosts(page = 1, limit = 10, filters = {}) {
        const offset = (page - 1) * limit;
        const whereClause = { isDeleted: false };

        // Filtros
        if (filters.visibility) {
            whereClause.visibility = filters.visibility;
        }

        if (filters.hasMedia !== undefined) {
            if (filters.hasMedia === 'true') {
                whereClause.mediaUrl = { [Op.ne]: null };
            } else {
                whereClause.mediaUrl = null;
            }
        }

        if (filters.authorRole) {
            const role = await Role.findOne({ where: { key: filters.authorRole } });
            if (role) {
                whereClause['$author.roleId$'] = role.id;
            }
        }

        if (filters.search) {
            whereClause.content = { [Op.iLike]: `%${filters.search}%` };
        }

        const { count, rows } = await Post.findAndCountAll({
            where: whereClause,
            include: [
                {
                    model: User,
                    as: 'author',
                    attributes: ['id', 'firstName', 'lastName', 'email', 'avatarUrl', 'approvalStatus', 'occupation'],
                    include: [{
                        model: Role,
                        as: 'role',
                        attributes: ['key', 'name']
                    }]
                },
                {
                    model: Comment,
                    as: 'comments',
                    attributes: ['id'],
                    where: { isDeleted: false },
                    required: false
                },
                {
                    model: Reaction,
                    as: 'reactions',
                    attributes: ['id', 'type'],
                    required: false
                },
                {
                    model: Share,
                    as: 'shares',
                    attributes: ['id'],
                    where: { isDeleted: false },
                    required: false
                }
            ],
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['created_at', 'DESC']],
            distinct: true
        });

        return {
            data: rows.map(post => this._formatAdminPostResponse(post)),
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: count,
                pages: Math.ceil(count / limit)
            }
        };
    }

    /**
     * Obtener detalles completos de una publicación
     */
    async getPostDetails(postId) {
        const post = await Post.findByPk(postId, {
            include: [
                {
                    model: User,
                    as: 'author',
                    attributes: ['id', 'firstName', 'lastName', 'email', 'avatarUrl', 'approvalStatus', 'occupation', 'isActive'],
                    include: [{
                        model: Role,
                        as: 'role',
                        attributes: ['key', 'name']
                    }]
                },
                {
                    model: Comment,
                    as: 'comments',
                    where: { isDeleted: false },
                    required: false,
                    include: [{
                        model: User,
                        as: 'author',
                        attributes: ['id', 'firstName', 'lastName']
                    }]
                },
                {
                    model: Reaction,
                    as: 'reactions',
                    required: false,
                    include: [{
                        model: User,
                        as: 'user',
                        attributes: ['id', 'firstName', 'lastName']
                    }]
                },
                {
                    model: Share,
                    as: 'shares',
                    where: { isDeleted: false },
                    required: false,
                    include: [{
                        model: User,
                        as: 'user',
                        attributes: ['id', 'firstName', 'lastName']
                    }]
                }
            ]
        });

        if (!post) {
            throw new Error('Post not found');
        }

        return this._formatDetailedPostResponse(post);
    }

    /**
     * Eliminar publicación o share (soft delete) con registro de moderación
     */
    async deletePost(itemId, adminId, reason = 'Inappropriate content') {
        // Buscar en posts y shares
        const [post, share] = await Promise.all([
            Post.findByPk(itemId),
            Share.findByPk(itemId)
        ]);

        const item = post || share;
        const itemType = post ? 'post' : 'share';

        if (!item) {
            throw new Error('Post or share not found');
        }

        if (item.isDeleted) {
            throw new Error(`${itemType} already deleted`);
        }

        // Usar transacción para consistencia
        const transaction = await sequelize.transaction();

        try {
            // Eliminar item (soft delete)
            await item.update({ isDeleted: true }, { transaction });

            // Registrar acción de moderación
            await ModerationAction.create({
                adminId,
                targetType: itemType,
                targetId: itemId,
                action: 'delete',
                reason
            }, { transaction });

            await transaction.commit();

            return {
                message: `${itemType} deleted successfully`,
                itemId,
                itemType,
                reason
            };
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    /**
     * Obtener estadísticas de contenido
     */
    async getContentStats() {
        const [totalPosts, activePosts, deletedPosts, totalComments, totalReactions, totalShares, visibilityStats, mediaStats] = await Promise.all([
            Post.count(),
            Post.count({ where: { isDeleted: false } }),
            Post.count({ where: { isDeleted: true } }),
            Comment.count({ where: { isDeleted: false } }),
            Reaction.count(),
            Share.count({ where: { isDeleted: false } }),
            this._getVisibilityStats(),
            this._getMediaStats()
        ]);

        const reactionStats = await this._getReactionStats();

        return {
            posts: {
                total: totalPosts,
                active: activePosts,
                deleted: deletedPosts
            },
            comments: totalComments,
            reactions: {
                total: totalReactions,
                byType: reactionStats
            },
            shares: totalShares,
            visibility: visibilityStats,
            media: mediaStats
        };
    }

    /**
     * Estadísticas por visibilidad
     */
    async _getVisibilityStats() {
        const stats = await Post.findAll({
            attributes: [
                'visibility',
                [sequelize.fn('COUNT', sequelize.col('id')), 'count']
            ],
            where: { isDeleted: false },
            group: ['visibility'],
            raw: true
        });

        return stats.reduce((acc, stat) => {
            acc[stat.visibility] = parseInt(stat.count);
            return acc;
        }, { public: 0, private: 0, connections: 0 });
    }

    /**
     * Estadísticas de media
     */
    async _getMediaStats() {
        const [withMedia, withoutMedia] = await Promise.all([
            Post.count({ where: { mediaUrl: { [Op.ne]: null }, isDeleted: false } }),
            Post.count({ where: { mediaUrl: null, isDeleted: false } })
        ]);

        return {
            withMedia,
            withoutMedia,
            percentage: withMedia > 0 ? Math.round((withMedia / (withMedia + withoutMedia)) * 100) : 0
        };
    }

    /**
     * Estadísticas de reacciones
     */
    async _getReactionStats() {
        const stats = await Reaction.findAll({
            attributes: [
                'type',
                [sequelize.fn('COUNT', sequelize.col('id')), 'count']
            ],
            group: ['type'],
            raw: true
        });

        return stats.reduce((acc, stat) => {
            acc[stat.type] = parseInt(stat.count);
            return acc;
        }, { like: 0, love: 0, laugh: 0, angry: 0, sad: 0 });
    }

    /**
     * Formatear respuesta de post para admin
     */
    _formatAdminPostResponse(post) {
        const plainPost = post.get ? post.get({ plain: true }) : post;

        return {
            id: plainPost.id,
            content: plainPost.content?.substring(0, 200) + (plainPost.content?.length > 200 ? '...' : ''),
            mediaUrl: plainPost.mediaUrl,
            visibility: plainPost.visibility,
            isDeleted: plainPost.isDeleted,
            author: {
                id: plainPost.author?.id,
                name: `${plainPost.author?.firstName} ${plainPost.author?.lastName}`,
                email: plainPost.author?.email,
                avatarUrl: plainPost.author?.avatarUrl,
                role: plainPost.author?.role?.key
            },
            stats: {
                comments: plainPost.comments?.length || 0,
                reactions: plainPost.reactions?.length || 0,
                shares: plainPost.shares?.length || 0
            },
            created_at: plainPost.created_at,
            updated_at: plainPost.updated_at
        };
    }

    /**
     * Obtener historial de moderación
     */
    async getModerationHistory(page = 1, limit = 10, filters = {}) {
        const offset = (page - 1) * limit;
        const whereClause = {};

        if (filters.targetType) {
            whereClause.targetType = filters.targetType;
        }

        if (filters.action) {
            whereClause.action = filters.action;
        }

        const { count, rows } = await ModerationAction.findAndCountAll({
            where: whereClause,
            include: [{
                model: User,
                as: 'admin',
                attributes: ['id', 'firstName', 'lastName', 'email']
            }],
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['created_at', 'DESC']]
        });

        return {
            data: rows.map(action => this._formatModerationActionResponse(action)),
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: count,
                pages: Math.ceil(count / limit)
            }
        };
    }

    /**
     * Formatear respuesta de acción de moderación
     */
    _formatModerationActionResponse(action) {
        const plainAction = action.get ? action.get({ plain: true }) : action;

        return {
            id: plainAction.id,
            targetType: plainAction.targetType,
            targetId: plainAction.targetId,
            action: plainAction.action,
            reason: plainAction.reason,
            admin: {
                id: plainAction.admin?.id,
                name: `${plainAction.admin?.firstName} ${plainAction.admin?.lastName}`,
                email: plainAction.admin?.email
            },
            created_at: plainAction.created_at
        };
    }

    // ===== DASHBOARD Y REPORTES =====

    /**
     * Obtener métricas del dashboard principal
     */
    async getDashboardMetrics() {
        const [userStats, contentStats, activityStats, moderationStats] = await Promise.all([
            this.getUserStats(),
            this.getContentStats(),
            this._getActivityStats(),
            this._getModerationStats()
        ]);

        return {
            users: userStats,
            content: contentStats,
            activity: activityStats,
            moderation: moderationStats,
            timestamp: new Date().toISOString()
        };
    }

    /**
     * Reporte de actividad del sistema
     */
    async getActivityReport(period = '7d') {
        const days = this._getPeriodDays(period);
        const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

        const [dailyActivity, userActivity, contentActivity] = await Promise.all([
            this._getDailyActivity(startDate),
            this._getUserActivity(startDate),
            this._getContentActivity(startDate)
        ]);

        return {
            period,
            startDate: startDate.toISOString(),
            endDate: new Date().toISOString(),
            daily: dailyActivity,
            users: userActivity,
            content: contentActivity
        };
    }

    /**
     * Exportar datos en formato CSV
     */
    async exportData(type, format = 'csv', filters = {}) {
        let data = [];
        let headers = [];

        switch (type) {
            case 'users':
                const users = await this._getUsersForExport(filters);
                headers = ['ID', 'Email', 'Nombre', 'Apellido', 'Rol', 'Estado', 'Verificado', 'Fecha Registro'];
                data = users.map(user => [
                    user.id, user.email, user.firstName, user.lastName,
                    user.role?.key, user.isActive ? 'Activo' : 'Inactivo',
                    user.emailVerified ? 'Sí' : 'No', user.created_at
                ]);
                break;

            case 'posts':
                const posts = await this._getPostsForExport(filters);
                headers = ['ID', 'Autor', 'Contenido', 'Visibilidad', 'Multimedia', 'Comentarios', 'Reacciones', 'Fecha'];
                data = posts.map(post => [
                    post.id, post.author?.name,
                    post.content?.substring(0, 100) + '...',
                    post.visibility, post.mediaUrl ? 'Sí' : 'No',
                    post.stats?.comments || 0, post.stats?.reactions || 0,
                    post.created_at
                ]);
                break;

            case 'moderation':
                const actions = await this._getModerationForExport(filters);
                headers = ['ID', 'Admin', 'Tipo', 'Acción', 'Razón', 'Fecha'];
                data = actions.map(action => [
                    action.id, action.admin?.name, action.targetType,
                    action.action, action.reason || 'Sin razón', action.created_at
                ]);
                break;
        }

        if (format === 'csv') {
            return this._generateCSV(headers, data);
        }

        return { headers, data };
    }

    /**
     * Estadísticas de actividad
     */
    async _getActivityStats() {
        const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const last7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

        const [newUsers24h, newPosts24h, newComments24h, newUsers7d, newPosts7d] = await Promise.all([
            User.count({ where: { created_at: { [Op.gte]: last24h }, isDeleted: false } }),
            Post.count({ where: { created_at: { [Op.gte]: last24h }, isDeleted: false } }),
            Comment.count({ where: { created_at: { [Op.gte]: last24h }, isDeleted: false } }),
            User.count({ where: { created_at: { [Op.gte]: last7d }, isDeleted: false } }),
            Post.count({ where: { created_at: { [Op.gte]: last7d }, isDeleted: false } })
        ]);

        return {
            last24h: { users: newUsers24h, posts: newPosts24h, comments: newComments24h },
            last7d: { users: newUsers7d, posts: newPosts7d }
        };
    }

    /**
     * Estadísticas de moderación
     */
    async _getModerationStats() {
        const [totalActions, last7d, byAction] = await Promise.all([
            ModerationAction.count(),
            ModerationAction.count({ where: { created_at: { [Op.gte]: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } }),
            this._getModerationByAction()
        ]);

        return {
            total: totalActions,
            last7d,
            byAction
        };
    }

    async _getModerationByAction() {
        const stats = await ModerationAction.findAll({
            attributes: [
                'action',
                [sequelize.fn('COUNT', sequelize.col('id')), 'count']
            ],
            group: ['action'],
            raw: true
        });

        return stats.reduce((acc, stat) => {
            acc[stat.action] = parseInt(stat.count);
            return acc;
        }, { delete: 0, suspend: 0, approve: 0, reject: 0 });
    }

    _getPeriodDays(period) {
        const periods = { '1d': 1, '7d': 7, '30d': 30, '90d': 90 };
        return periods[period] || 7;
    }

    async _getDailyActivity(startDate) {
        const query = `
            SELECT 
                DATE(created_at) as date,
                COUNT(*) as total
            FROM (
                SELECT created_at FROM users WHERE created_at >= :startDate AND is_deleted = false
                UNION ALL
                SELECT created_at FROM posts WHERE created_at >= :startDate AND is_deleted = false
                UNION ALL
                SELECT created_at FROM comments WHERE created_at >= :startDate AND is_deleted = false
            ) as activity
            GROUP BY DATE(created_at)
            ORDER BY date DESC
        `;

        return await sequelize.query(query, {
            replacements: { startDate },
            type: sequelize.QueryTypes.SELECT
        });
    }

    async _getUserActivity(startDate) {
        return {
            newRegistrations: await User.count({ where: { created_at: { [Op.gte]: startDate }, isDeleted: false } }),
            activeUsers: await User.count({ where: { updated_at: { [Op.gte]: startDate }, isActive: true, isDeleted: false } })
        };
    }

    async _getContentActivity(startDate) {
        const [newPosts, newComments, newReactions] = await Promise.all([
            Post.count({ where: { created_at: { [Op.gte]: startDate }, isDeleted: false } }),
            Comment.count({ where: { created_at: { [Op.gte]: startDate }, isDeleted: false } }),
            Reaction.count({ where: { created_at: { [Op.gte]: startDate } } })
        ]);

        return { newPosts, newComments, newReactions };
    }

    async _getUsersForExport(filters) {
        return await User.scope('includeDeleted').findAll({
            include: [{ model: Role, as: 'role', attributes: ['key'] }],
            attributes: ['id', 'email', 'firstName', 'lastName', 'isActive', 'emailVerified', 'created_at'],
            order: [['created_at', 'DESC']],
            limit: 10000 // Límite para exportación
        });
    }

    async _getPostsForExport(filters) {
        return await Post.scope('withDeleted').findAll({
            include: [{
                model: User,
                as: 'author',
                attributes: ['firstName', 'lastName']
            }],
            attributes: ['id', 'content', 'visibility', 'mediaUrl', 'created_at'],
            order: [['created_at', 'DESC']],
            limit: 10000
        });
    }

    async _getModerationForExport(filters) {
        return await ModerationAction.findAll({
            include: [{
                model: User,
                as: 'admin',
                attributes: ['firstName', 'lastName']
            }],
            order: [['created_at', 'DESC']],
            limit: 10000
        });
    }

    _generateCSV(headers, data) {
        const csvContent = [
            headers.join(','),
            ...data.map(row => row.map(cell => `"${cell || ''}"`).join(','))
        ].join('\n');

        return {
            content: csvContent,
            filename: `hive-export-${Date.now()}.csv`,
            contentType: 'text/csv'
        };
    }

    /**
     * Listar posts para aprobación con filtros
     */
    async getAllPostsForApproval(page = 1, limit = 10, filters = {}) {
        const offset = (page - 1) * limit;
        const whereClause = { isDeleted: false };

        // Filtro por estado de aprobación
        if (filters.status) {
            whereClause.approvalStatus = filters.status;
        }

        // Filtro por fecha
        if (filters.dateFrom || filters.dateTo) {
            whereClause.created_at = {};
            if (filters.dateFrom) {
                whereClause.created_at[Op.gte] = new Date(filters.dateFrom);
            }
            if (filters.dateTo) {
                whereClause.created_at[Op.lte] = new Date(filters.dateTo + ' 23:59:59');
            }
        }

        // Filtro de búsqueda unificado (contenido, nombre completo y email)
        let postWhere = { ...whereClause };
        let shareWhere = { isDeleted: false };

        // Aplicar filtro de fechas también a shares
        if (filters.dateFrom || filters.dateTo) {
            shareWhere.created_at = {};
            if (filters.dateFrom) {
                shareWhere.created_at[Op.gte] = new Date(filters.dateFrom);
            }
            if (filters.dateTo) {
                shareWhere.created_at[Op.lte] = new Date(filters.dateTo + ' 23:59:59');
            }
        }

        // Aplicar filtro de status también a shares
        if (filters.status) {
            shareWhere.approvalStatus = filters.status;
        }

        // Incluir shares siempre, ya que también tienen approvalStatus
        const shouldIncludeShares = true;

        // Obtener posts y shares por separado y combinar
        const promises = [
            Post.findAll({
                where: postWhere,
                attributes: ['id', 'userId', 'content', 'mediaUrl', 'visibility', 'approvalStatus', 'isDeleted', 'created_at', 'updated_at'],
                include: [{
                    model: User,
                    as: 'author',
                    attributes: ['id', 'firstName', 'lastName', 'email', 'avatarUrl', 'approvalStatus', 'occupation', 'bannerUrl', 'isActive', 'emailVerified', 'roleId', 'phone', 'industry', 'company'],
                    include: [
                        {
                            model: Role,
                            as: 'role',
                            attributes: ['key', 'name']
                        },
                        {
                            model: BusinessProfile,
                            as: 'businessProfile',
                            required: false
                        }
                    ]
                }],
                order: [['created_at', 'DESC']]
            })
        ];

        if (shouldIncludeShares) {
            promises.push(
                Share.findAll({
                    where: shareWhere,
                    attributes: ['id', 'userId', 'postId', 'content', 'approvalStatus', 'visibility', 'isDeleted', 'created_at', 'updated_at'],
                    include: [
                        {
                            model: User,
                            as: 'user',
                            attributes: ['id', 'firstName', 'lastName', 'email', 'avatarUrl', 'approvalStatus', 'occupation', 'bannerUrl', 'isActive', 'emailVerified', 'roleId', 'phone', 'industry', 'company'],
                            include: [
                                {
                                    model: Role,
                                    as: 'role',
                                    attributes: ['key', 'name']
                                },
                                {
                                    model: BusinessProfile,
                                    as: 'businessProfile',
                                    required: false
                                }
                            ]
                        },
                        {
                            model: Post,
                            as: 'post',
                            attributes: ['content', 'mediaUrl']
                        }
                    ],
                    order: [['created_at', 'DESC']]
                })
            );
        }

        const results = await Promise.all(promises);
        let posts = results[0];
        let shares = shouldIncludeShares ? results[1] : [];

        // Filtrar en memoria si hay búsqueda (para ignorar acentos)
        if (filters.search) {
            const normalizedSearch = filters.search.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

            posts = posts.filter(post => {
                const plainPost = post.get({ plain: true });
                const content = (plainPost.content || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                const email = (plainPost.author?.email || '').toLowerCase();
                const firstName = (plainPost.author?.firstName || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                const lastName = (plainPost.author?.lastName || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                const representative = (plainPost.author?.businessProfile?.representative || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                const fullName = `${firstName} ${lastName}`;

                return content.includes(normalizedSearch) ||
                    email.includes(normalizedSearch) ||
                    firstName.includes(normalizedSearch) ||
                    lastName.includes(normalizedSearch) ||
                    fullName.includes(normalizedSearch) ||
                    representative.includes(normalizedSearch);
            });

            shares = shares.filter(share => {
                const plainShare = share.get({ plain: true });
                const content = (plainShare.content || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                const email = (plainShare.user?.email || '').toLowerCase();
                const firstName = (plainShare.user?.firstName || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                const lastName = (plainShare.user?.lastName || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                const representative = (plainShare.user?.businessProfile?.representative || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                const fullName = `${firstName} ${lastName}`;

                return content.includes(normalizedSearch) ||
                    email.includes(normalizedSearch) ||
                    firstName.includes(normalizedSearch) ||
                    lastName.includes(normalizedSearch) ||
                    fullName.includes(normalizedSearch) ||
                    representative.includes(normalizedSearch);
            });
        }

        // Combinar y ordenar por fecha
        const allItems = [
            ...posts.map(post => ({ ...post.get({ plain: true }), type: 'post' })),
            ...shares.map(share => ({ ...share.get({ plain: true }), type: 'share' }))
        ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

        const total = allItems.length;

        // Si hay parámetros de paginación, aplicarla
        if (page && limit) {
            const paginatedItems = allItems.slice(offset, offset + parseInt(limit));
            
            return {
                data: paginatedItems.map(post => this._formatApprovalPostResponse(post)),
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / limit)
                }
            };
        }

        // Sin paginación, devolver todos
        return {
            data: allItems.map(post => this._formatApprovalPostResponse(post)),
            pagination: {
                page: 1,
                limit: total,
                total,
                pages: 1
            }
        };
    }

    /**
     * Cambiar estado de aprobación de post o share
     */
    async updatePostApproval(itemId, status, reason, adminId) {
        // Buscar en posts y shares
        const [post, share] = await Promise.all([
            Post.findByPk(itemId, {
                include: [{
                    model: User,
                    as: 'author',
                    attributes: ['id', 'firstName', 'lastName', 'email']
                }]
            }),
            Share.findOne({
                where: { id: itemId },
                include: [{
                    model: User,
                    as: 'user',
                    attributes: ['id', 'firstName', 'lastName', 'email']
                }]
            })
        ]);

        const item = post || share;
        const itemType = post ? 'post' : 'share';

        if (!item) {
            throw new Error('Post or share not found');
        }

        const transaction = await sequelize.transaction();

        try {
            // Actualizar estado de aprobación para posts y shares
            await item.update({ approvalStatus: status }, { transaction });

            // Si se rechaza, ocultar contenido
            if (status === 'rejected') {
                if (itemType === 'post') {
                    await item.update({ visibility: 'private' }, { transaction });
                } else if (itemType === 'share') {
                    await item.update({ visibility: 'private' }, { transaction });
                }
            } else if (status === 'approved') {
                if (itemType === 'post') {
                    await item.update({ visibility: 'public' }, { transaction });
                } else if (itemType === 'share') {
                    await item.update({ visibility: 'public' }, { transaction });
                }
            }

            // Registrar acción de moderación
            await ModerationAction.create({
                adminId,
                targetType: itemType,
                targetId: itemId,
                action: status === 'approved' ? 'approve' : 'reject',
                reason: reason || `${itemType} ${status} by admin`
            }, { transaction });

            await transaction.commit();

            // Notificar al autor si el contenido fue rechazado
            if (status === 'rejected') {
                const authorId = post ? post.author?.id : share?.user?.id;

                if (authorId) {
                    try {
                        const admin = await User.findByPk(adminId, {
                            attributes: ['id', 'firstName', 'lastName']
                        });

                        const adminName = admin ? `${admin.firstName} ${admin.lastName}`.trim() : 'Administrador';

                        const notificationService = (await import('./notificationService.js')).default;
                        await notificationService.contentDeleted(
                            authorId,
                            adminName,
                            adminId,
                            itemType,
                            itemId,
                            reason || 'Content rejected by moderation'
                        );
                    } catch (notifError) {
                        console.error('❌ Error al enviar notificación:', notifError);
                    }
                }
            }

            return {
                message: `${itemType} ${status} successfully`,
                itemId,
                itemType,
                visibility: item.visibility,
                status,
                reason
            };
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    /**
     * Formatear respuesta de post para aprobación
     */
    _formatApprovalPostResponse(item) {
        const plainItem = item.get ? item.get({ plain: true }) : item;

        if (plainItem.type === 'share') {
            const roleKey = plainItem.user?.role?.key;
            const isBusinessOrPark = roleKey === 'empresa' || roleKey === 'parque_industrial';

            let firstName, lastName, empresa;
            if (isBusinessOrPark && plainItem.user?.businessProfile) {
                firstName = plainItem.user.businessProfile.representative;
                lastName = null;
                empresa = plainItem.user.firstName;
            } else {
                firstName = plainItem.user?.firstName;
                lastName = plainItem.user?.lastName;
                empresa = plainItem.user?.company || null;
            }

            return {
                id: plainItem.id,
                type: 'share',
                postCode: null,
                content: plainItem.content || plainItem.post?.content,
                mediaUrl: plainItem.post?.mediaUrl || null,
                visibility: plainItem.visibility || 'public',
                approvalStatus: plainItem.approvalStatus || 'approved',
                isDeleted: plainItem.isDeleted || plainItem.is_deleted || false,
                author: {
                    id: plainItem.user?.id,
                    firstName,
                    lastName,
                    email: plainItem.user?.email,
                    avatarUrl: plainItem.user?.avatarUrl,
                    role: {
                        key: roleKey,
                        name: plainItem.user?.role?.name
                    },
                    phone: plainItem.user?.phone || null,
                    sector: plainItem.user?.industry || null,
                    empresa,
                    isActive: plainItem.user?.isActive,
                    emailVerified: plainItem.user?.emailVerified
                },
                created_at: plainItem.created_at,
                updated_at: plainItem.updated_at
            };
        }

        const roleKey = plainItem.author?.role?.key;
        const isBusinessOrPark = roleKey === 'empresa' || roleKey === 'parque_industrial';

        let firstName, lastName, empresa;
        if (isBusinessOrPark && plainItem.author?.businessProfile) {
            firstName = plainItem.author.businessProfile.representative;
            lastName = null;
            empresa = plainItem.author.firstName;
        } else {
            firstName = plainItem.author?.firstName;
            lastName = plainItem.author?.lastName;
            empresa = plainItem.author?.company || null;
        }

        return {
            id: plainItem.id,
            type: 'post',
            postCode: plainItem.postCode || null,
            content: plainItem.content,
            mediaUrl: plainItem.mediaUrl || plainItem.media_url || null,
            visibility: plainItem.visibility,
            approvalStatus: plainItem.approvalStatus || plainItem.approval_status || 'approved',
            isDeleted: plainItem.isDeleted || plainItem.is_deleted || false,
            author: {
                id: plainItem.author?.id,
                firstName,
                lastName,
                email: plainItem.author?.email,
                avatarUrl: plainItem.author?.avatarUrl,
                role: {
                    key: roleKey,
                    name: plainItem.author?.role?.name
                },
                phone: plainItem.author?.phone || null,
                sector: plainItem.author?.industry || null,
                empresa,
                isActive: plainItem.author?.isActive,
                emailVerified: plainItem.author?.emailVerified
            },
            created_at: plainItem.created_at,
            updated_at: plainItem.updated_at
        };
    }

    /**
     * Formatear respuesta detallada de post
     */
    _formatDetailedPostResponse(post) {
        const plainPost = post.get({ plain: true });

        return {
            id: plainPost.id,
            content: plainPost.content,
            mediaUrl: plainPost.mediaUrl,
            visibility: plainPost.visibility,
            isDeleted: plainPost.isDeleted,
            author: {
                id: plainPost.author?.id,
                firstName: plainPost.author?.firstName,
                lastName: plainPost.author?.lastName,
                email: plainPost.author?.email,
                avatarUrl: plainPost.author?.avatarUrl,
                isActive: plainPost.author?.isActive,
                role: {
                    key: plainPost.author?.role?.key,
                    name: plainPost.author?.role?.name
                }
            },
            comments: plainPost.comments?.map(comment => ({
                id: comment.id,
                content: comment.content?.substring(0, 100) + (comment.content?.length > 100 ? '...' : ''),
                author: {
                    id: comment.author?.id,
                    name: `${comment.author?.firstName} ${comment.author?.lastName}`
                },
                created_at: comment.created_at
            })) || [],
            reactions: plainPost.reactions?.map(reaction => ({
                id: reaction.id,
                type: reaction.type,
                user: {
                    id: reaction.user?.id,
                    name: `${reaction.user?.firstName} ${reaction.user?.lastName}`
                },
                created_at: reaction.created_at
            })) || [],
            shares: plainPost.shares?.map(share => ({
                id: share.id,
                user: {
                    id: share.user?.id,
                    name: `${share.user?.firstName} ${share.user?.lastName}`
                },
                created_at: share.created_at
            })) || [],
            created_at: plainPost.created_at,
            updated_at: plainPost.updated_at
        };
    }
}

export default new AdminService();