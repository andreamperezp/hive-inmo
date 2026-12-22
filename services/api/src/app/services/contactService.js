import { Op } from 'sequelize';
import dbManager from '../../database/manager.js';
import { formatContactUserResponse, formatContactRequestResponse } from '../utils/responseFormatter.js';
import { filterUsersArrayByPlan } from '../utils/planFieldFilter.js';
import emailService from './emailService.js';
import notificationService from './notificationService.js';

const { User, ContactRequest, Contact, Role, UserSubscription, SubscriptionPlan } = dbManager.models;

class ContactService {
    async sendContactRequest(senderId, receiverId, message = null) {
        if (senderId === receiverId) {
            throw new Error('Cannot send contact request to yourself');
        }
        const receiver = await User.findByPk(receiverId);
        
        if (!receiver || !receiver.isActive) {
            throw new Error('User not found or inactive');
        }

        // Verificar solicitud existente o contacto ya establecido
        const [existingRequest, existingContact] = await Promise.all([
            this._findExistingRequest(senderId, receiverId),
            this._findExistingContact(senderId, receiverId)
        ]);

        // Si existe una solicitud, manejar según su estado
        if (existingRequest) {
            if (existingRequest.status === 'pending' && !existingRequest.isDeleted) {
                throw new Error('Contact request already exists');
            }
            
            // Si está cancelada o rechazada, reactivarla con los roles correctos
            if (existingRequest.isDeleted || existingRequest.status === 'rejected') {
                await existingRequest.update({
                    senderId,
                    receiverId,
                    status: 'pending',
                    isDeleted: false,
                    message: message || existingRequest.message
                });
                const requestWithUsers = await this._getRequestWithUsers(existingRequest.id);
                
                // Enviar notificaciones al reactivar
                try {
                    const senderName = this._getUserDisplayName(requestWithUsers.sender);
                    await notificationService.contactRequest(receiverId, senderName, senderId);
                } catch (error) {
                    console.error('❌ Error sending contact request notification:', error);
                }
                
                return formatContactRequestResponse(requestWithUsers);
            }
            
            // Si está aceptada pero no hay contacto real (fue eliminado), permitir reactivar
            if (existingRequest.status === 'accepted' && !existingContact) {
                await existingRequest.update({
                    senderId,
                    receiverId,
                    status: 'pending',
                    message: message || existingRequest.message
                });
                const requestWithUsers = await this._getRequestWithUsers(existingRequest.id);
                // Enviar notificaciones al reactivar
                try {
                    const senderName = this._getUserDisplayName(requestWithUsers.sender);
                    await notificationService.contactRequest(receiverId, senderName, senderId);
                } catch (error) {
                    console.error('❌ Error sending contact request notification:', error);
                }
                return formatContactRequestResponse(requestWithUsers);
            }
            
            // Si está aceptada y hay contacto real activo
            if (existingRequest.status === 'accepted' && existingContact) {
                throw new Error('Users are already contacts');
            }
        }

        if (existingContact) {
            throw new Error('Users are already contacts');
        }

        const request = await ContactRequest.create({
            senderId, receiverId, message, status: 'pending'
        });

        const requestWithUsers = await this._getRequestWithUsers(request.id);
        
        // Enviar notificaciones al receptor
        try {
            const senderName = this._getUserDisplayName(requestWithUsers.sender);
            const senderRole = this._getRoleDisplayName(requestWithUsers.sender.role.key);
            const senderAvatar = requestWithUsers.sender.avatarUrl;
            const senderBanner = requestWithUsers.sender.bannerUrl;
            
            await Promise.allSettled([
                emailService.sendContactRequest(receiver.email, senderName, senderRole, message, senderAvatar, senderBanner),
                notificationService.contactRequest(receiverId, senderName, senderId)
            ]);
        } catch (error) {
            console.error('❌ Error sending contact request notifications:', error);
        }
        
        return formatContactRequestResponse(requestWithUsers);
    }

    async getContactRequests(userId, type = 'received', status = null, page = 1, limit = 10) {
        const offset = (page - 1) * limit;
        const where = this._buildRequestWhereClause(userId, type, status);

        const { count, rows } = await ContactRequest.findAndCountAll({
            where,
            include: this._getRequestIncludes(),
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['created_at', 'DESC']]
        });

        return {
            data: rows.map(formatContactRequestResponse),
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: count,
                pages: Math.ceil(count / limit)
            }
        };
    }

    async updateContactRequestStatus(requestId, userId, status) {
        const allowedStatuses = ['pending', 'accepted', 'rejected'];
        if (!allowedStatuses.includes(status)) {
            throw new Error('Invalid status value');
        }

        const request = await ContactRequest.findByPk(requestId);

        if (!request) {
            throw new Error('Contact request not found');
        }

        if (request.receiverId !== userId) {
            throw new Error('Not authorized to update this request');
        }

        if (request.status !== 'pending' && !request.isDeleted) {
            throw new Error('Request already processed');
        }

        await request.update({ status, isDeleted: false });

        if (status === 'accepted') {
            await this._createBidirectionalContact(request.senderId, request.receiverId);
            
            // Enviar notificaciones al remitente original
            try {
                const [senderUser, accepterUser] = await Promise.all([
                    User.findByPk(request.senderId, { attributes: ['email'] }),
                    User.findByPk(request.receiverId, {
                        attributes: ['firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation', 'bannerUrl'],
                        include: [
                            { model: Role, as: 'role', attributes: ['key'] },
                            { model: dbManager.models.BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
                        ]
                    })
                ]);
                
                if (senderUser && accepterUser) {
                    const accepterName = this._getUserDisplayName(accepterUser);
                    const accepterRole = this._getRoleDisplayName(accepterUser.role.key);
                    const accepterAvatar = accepterUser.avatarUrl;
                    const accepterBanner = accepterUser.bannerUrl;
                    
                    await Promise.allSettled([
                        emailService.sendContactAccepted(senderUser.email, accepterName, accepterRole, accepterAvatar, accepterBanner),
                        notificationService.contactAccepted(request.senderId, accepterName, request.receiverId)
                    ]);
                }
            } catch (error) {
                console.error('Error sending contact accepted notifications:', error);
            }
        }

        const requestWithUsers = await this._getRequestWithUsers(requestId);
        return formatContactRequestResponse(requestWithUsers);
    }

    async cancelContactRequest(requestId, userId) {
        const request = await ContactRequest.findByPk(requestId);

        if (!request) {
            throw new Error('Contact request not found');
        }

        if (request.senderId !== userId) {
            throw new Error('Not authorized to cancel this request');
        }

        if (request.status !== 'pending') {
            throw new Error('Cannot cancel processed request');
        }

        await request.update({ isDeleted: true });
        return { message: 'Contact request cancelled successfully' };
    }

    async getContacts(userId, page = 1, limit = 10) {
        const offset = (page - 1) * limit;

        const { count, rows } = await Contact.findAndCountAll({
            where: { userId, isDeleted: false },
            include: [{
                model: User, as: 'contact',
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation', 'bannerUrl', 'bio', 'province', 'city', 'industry', 'company', 'industrialSectors', 'phone', 'emailVerified'],
                include: [
                    { model: Role, as: 'role', attributes: ['key'] },
                    { model: dbManager.models.BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
                ]
            }],
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['connected_at', 'DESC']]
        });

        return {
            data: rows.map(contact => formatContactUserResponse(contact.contact)),
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: count,
                pages: Math.ceil(count / limit)
            }
        };
    }

    async removeContact(userId, targetUserId) {
        const contacts = await Contact.findAll({
            where: {
                [Op.or]: [
                    { userId, contactId: targetUserId },
                    { userId: targetUserId, contactId: userId }
                ],
                isDeleted: false
            }
        });

        if (contacts.length === 0) {
            throw new Error('Contact relationship not found');
        }

        await Promise.all(
            contacts.map(contact => contact.update({ isDeleted: true }))
        );

        return { message: 'Contact removed successfully' };
    }

    async getConnectionStatus(userId, targetUserId) {
        const contact = await this._findExistingContact(userId, targetUserId);
        if (contact) {
            return { status: 'connected', connectedAt: contact.connectedAt };
        }

        const existingRequest = await this._findExistingRequest(userId, targetUserId);
        if (existingRequest && !existingRequest.isDeleted) {
            return {
                status: existingRequest.status,
                type: existingRequest.senderId === userId ? 'sent' : 'received',
                requestId: existingRequest.id
            };
        }

        return { status: 'none' };
    }

    async getContactSuggestions(userId, page = 1, limit = 10) {
        const offset = (page - 1) * limit;
        const excludeIds = await this._getExcludedUserIds(userId);
        
        // Obtener sectores industriales del usuario actual
        const currentUser = await User.findByPk(userId, {
            attributes: ['industrialSectors'],
            include: [{
                model: dbManager.models.BusinessProfile,
                as: 'businessProfile',
                attributes: ['industrialSectors'],
                required: false
            }]
        });
        
        // Usar sectores de users (personas) o business_profiles (empresas/parques)
        const userIndustrialSectors = currentUser?.industrialSectors || 
                                    currentUser?.businessProfile?.industrialSectors || 
                                    [];
        
        // Si el usuario no tiene sectores industriales, devolver usuarios aleatorios
        if (userIndustrialSectors.length === 0) {
            const { count, rows } = await User.findAndCountAll({
                where: {
                    id: { [Op.notIn]: excludeIds },
                    isActive: true
                },
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation', 'bio', 'province', 'city'],
                include: [{ 
                    model: Role, 
                    as: 'role', 
                    attributes: ['key'],
                    where: { key: { [Op.ne]: 'super_admin' } }
                }],
                limit: parseInt(limit),
                offset: parseInt(offset),
                order: [['created_at', 'DESC']]
            });
            
            return {
                data: rows,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: count,
                    pages: Math.ceil(count / limit)
                }
            };
        }
        
        // Buscar usuarios con sectores industriales similares usando SQL raw para PostgreSQL
        const query = `
            SELECT u.id, u.first_name, u.last_name, u.avatar_url, u.banner_url, 
                   u.bio,
                   u.province, u.city, u.industry, u.company, u.industrial_sectors, u.phone, u.email_verified, u.email, r.key as role_key, u.created_at,
                   bp.address
            FROM users u
            INNER JOIN roles r ON u.role_id = r.id
            LEFT JOIN business_profiles bp ON u.id = bp.user_id
            WHERE u.id != $1
              AND u.id NOT IN (${excludeIds.map((_, i) => `$${i + 2}`).join(', ')})
              AND u.is_active = true
              AND r.key != 'super_admin'
              AND (
                u.industrial_sectors::jsonb ?| $${excludeIds.length + 2}::text[]
                OR bp.industrial_sectors::jsonb ?| $${excludeIds.length + 2}::text[]
              )
            ORDER BY u.created_at DESC
            LIMIT $${excludeIds.length + 3} OFFSET $${excludeIds.length + 4}
        `;
        
        const countQuery = `
            SELECT COUNT(u.id) as total
            FROM users u
            INNER JOIN roles r ON u.role_id = r.id
            LEFT JOIN business_profiles bp ON u.id = bp.user_id
            WHERE u.id != $1
              AND u.id NOT IN (${excludeIds.map((_, i) => `$${i + 2}`).join(', ')})
              AND u.is_active = true
              AND r.key != 'super_admin'
              AND (
                u.industrial_sectors::jsonb ?| $${excludeIds.length + 2}::text[]
                OR bp.industrial_sectors::jsonb ?| $${excludeIds.length + 2}::text[]
              )
        `;
        
        const queryParams = [userId, ...excludeIds, userIndustrialSectors, parseInt(limit), parseInt(offset)];
        const countParams = [userId, ...excludeIds, userIndustrialSectors];
        
        const [rows, countResult] = await Promise.all([
            dbManager.sequelize.query(query, {
                bind: queryParams,
                type: dbManager.sequelize.QueryTypes.SELECT
            }),
            dbManager.sequelize.query(countQuery, {
                bind: countParams,
                type: dbManager.sequelize.QueryTypes.SELECT
            })
        ]);
        
        // Formatear resultados
        const formattedRows = rows.map(formatContactUserResponse);
        
        const count = parseInt(countResult[0]?.total || 0);

        return {
            data: formattedRows,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: count,
                pages: Math.ceil(count / limit)
            }
        };
    }

    async getAvailableUsers(userId, page = 1, limit = 10) {
        const offset = (page - 1) * limit;
        const excludeIds = await this._getExcludedUserIds(userId);

        const { count, rows } = await User.findAndCountAll({
            where: {
                id: { [Op.notIn]: excludeIds },
                isActive: true
            },
            attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation', 'bannerUrl', 'bio', 'province', 'city', 'industry', 'company', 'industrialSectors', 'phone', 'emailVerified', 'email'],
            include: [
                { 
                    model: Role, 
                    as: 'role', 
                    attributes: ['key'],
                    where: { key: { [Op.ne]: 'super_admin' } }
                },
                { model: dbManager.models.BusinessProfile, as: 'businessProfile', attributes: ['address'], required: false }
            ],
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['created_at', 'DESC']]
        });

        return {
            data: rows.map(formatContactUserResponse),
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: count,
                pages: Math.ceil(count / limit)
            }
        };
    }

    async getSuggestedAndAvailableUsers(userId, page = 1, limit = 10) {
        const offset = (page - 1) * limit;
        const excludeIds = await this._getExcludedUserIds(userId);
        
        // Obtener plan del usuario observador
        const observerPlan = await this._getUserPlan(userId);
        
        // Obtener sugerencias primero (sin paginación)
        const suggestions = await this._getSuggestionsWithoutPagination(userId, excludeIds);
        const suggestionIds = suggestions.map(s => s.id);
        
        // Calcular cuántos usuarios necesitamos del resto
        const totalSuggestions = suggestions.length;
        const startIndex = offset;
        const endIndex = offset + parseInt(limit);
        
        let finalData = [];
        let totalCount = totalSuggestions;
        
        // Si estamos en las primeras páginas, incluir sugerencias
        if (startIndex < totalSuggestions) {
            const suggestionsSlice = suggestions.slice(startIndex, Math.min(endIndex, totalSuggestions));
            finalData = [...suggestionsSlice];
        }
        
        // Si necesitamos más usuarios, obtener del resto
        const remainingSlots = parseInt(limit) - finalData.length;
        if (remainingSlots > 0) {
            const additionalExcludeIds = [...excludeIds, ...suggestionIds];
            const remainingOffset = Math.max(0, startIndex - totalSuggestions);
            
            const { count: remainingCount, rows: remainingUsers } = await User.findAndCountAll({
                where: {
                    id: { [Op.notIn]: additionalExcludeIds },
                    isActive: true
                },
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation', 'bannerUrl', 'bio', 'province', 'city', 'industry', 'company', 'industrialSectors', 'phone', 'emailVerified', 'email'],
                include: [
                    { 
                        model: Role, 
                        as: 'role', 
                        attributes: ['key'],
                        where: { key: { [Op.ne]: 'super_admin' } }
                    },
                    { model: dbManager.models.BusinessProfile, as: 'businessProfile', attributes: ['address'], required: false }
                ],
                limit: remainingSlots,
                offset: remainingOffset,
                order: [['created_at', 'DESC']]
            });
            
            finalData = [...finalData, ...remainingUsers.map(formatContactUserResponse)];
            totalCount = totalSuggestions + remainingCount;
        }
        
        // Obtener contactsCount y connectionStatus para todos los usuarios
        const allUserIds = finalData.map(user => user.id);
        if (allUserIds.length > 0) {
            const [contactCounts, connectionStatuses] = await Promise.all([
                Contact.findAll({
                    where: { userId: { [Op.in]: allUserIds }, isDeleted: false },
                    attributes: ['userId', [dbManager.sequelize.fn('COUNT', dbManager.sequelize.col('contact_id')), 'contactCount']],
                    group: ['userId'],
                    raw: true
                }),
                this._getConnectionStatuses(userId, allUserIds)
            ]);
            
            const contactCountMap = contactCounts.reduce((acc, item) => {
                acc[item.userId] = parseInt(item.contactCount);
                return acc;
            }, {});
            
            finalData = finalData.map(user => ({
                ...user,
                contactsCount: contactCountMap[user.id] || 0,
                connectionStatus: connectionStatuses[user.id] || { status: 'none' }
            }));
        }
        
        // Filtrar campos según plan del observador
        const filteredData = filterUsersArrayByPlan(finalData, observerPlan);
        
        return {
            data: filteredData,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: totalCount,
                pages: Math.ceil(totalCount / parseInt(limit))
            }
        };
    }

    async _getSuggestionsWithoutPagination(userId, excludeIds) {
        // Obtener sectores industriales del usuario actual
        const currentUser = await User.findByPk(userId, {
            attributes: ['industrialSectors'],
            include: [{
                model: dbManager.models.BusinessProfile,
                as: 'businessProfile',
                attributes: ['industrialSectors'],
                required: false
            }]
        });
        
        const userIndustrialSectors = currentUser?.industrialSectors || 
                                    currentUser?.businessProfile?.industrialSectors || 
                                    [];
        
        // Si no tiene sectores, retornar array vacío
        if (userIndustrialSectors.length === 0) {
            return [];
        }
        
        // Buscar usuarios con sectores similares
        const query = `
            SELECT u.id, u.first_name, u.last_name, u.avatar_url, u.banner_url, 
                   u.bio,
                   u.province, u.city, u.industry, u.company, u.industrial_sectors, u.phone, u.email_verified, u.email, r.key as role_key, u.created_at,
                   bp.address
            FROM users u
            INNER JOIN roles r ON u.role_id = r.id
            LEFT JOIN business_profiles bp ON u.id = bp.user_id
            WHERE u.id != $1
              AND u.id NOT IN (${excludeIds.map((_, i) => `$${i + 2}`).join(', ')})
              AND u.is_active = true
              AND r.key != 'super_admin'
              AND (
                u.industrial_sectors::jsonb ?| $${excludeIds.length + 2}::text[]
                OR bp.industrial_sectors::jsonb ?| $${excludeIds.length + 2}::text[]
              )
            ORDER BY u.created_at DESC
        `;
        
        const queryParams = [userId, ...excludeIds, userIndustrialSectors];
        
        const rows = await dbManager.sequelize.query(query, {
            bind: queryParams,
            type: dbManager.sequelize.QueryTypes.SELECT
        });
        
        // Formatear resultados
        return rows.map(formatContactUserResponse);
    }

    // Métodos helper privados
    async _findExistingRequest(senderId, receiverId) {
        return await ContactRequest.unscoped().findOne({
            where: {
                [Op.or]: [
                    { senderId, receiverId },
                    { senderId: receiverId, receiverId: senderId }
                ]
            }
        });
    }

    async _findExistingContact(userId, contactId) {
        return await Contact.findOne({
            where: {
                [Op.or]: [
                    { userId, contactId },
                    { userId: contactId, contactId: userId }
                ],
                isDeleted: false
            }
        });
    }

    async _getRequestWithUsers(requestId) {
        const request = await ContactRequest.findByPk(requestId, {
            include: this._getRequestIncludes()
        });

        if (request) {
            // Formatear nombres según el tipo de usuario
            const formatUserName = (user) => {
                if (user.role.key === 'persona') {
                    return {
                        ...user.toJSON(),
                        displayName: `${user.firstName} ${user.lastName}`.trim()
                    };
                } else {
                    return {
                        ...user.toJSON(),
                        displayName: user.businessProfile?.representative || user.firstName || 'Sin nombre'
                    };
                }
            };

            return {
                ...request.toJSON(),
                sender: formatUserName(request.sender),
                receiver: formatUserName(request.receiver)
            };
        }

        return request;
    }

    _getRequestIncludes() {
        return [
            {
                model: User, as: 'sender',
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation', 'bannerUrl'],
                include: [
                    { model: Role, as: 'role', attributes: ['key'] },
                    { model: dbManager.models.BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
                ]
            },
            {
                model: User, as: 'receiver',
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation', 'bannerUrl'],
                include: [
                    { model: Role, as: 'role', attributes: ['key'] },
                    { model: dbManager.models.BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
                ]
            }
        ];
    }

    _buildRequestWhereClause(userId, type, status) {
        const where = { isDeleted: false };

        if (type === 'received') {
            where.receiverId = userId;
        } else if (type === 'sent') {
            where.senderId = userId;
        }

        if (status) {
            where.status = status;
        }

        return where;
    }

    async _createBidirectionalContact(senderId, receiverId) {
        const transaction = await dbManager.sequelize.transaction();
        
        try {
            // Buscar contactos existentes (incluyendo eliminados)
            const [contact1, contact2] = await Promise.all([
                Contact.unscoped().findOne({ where: { userId: senderId, contactId: receiverId } }),
                Contact.unscoped().findOne({ where: { userId: receiverId, contactId: senderId } })
            ]);

            const operations = [];
            
            // Reactivar o crear contacto 1
            if (contact1) {
                operations.push(contact1.update({ isDeleted: false, connectedAt: new Date() }, { transaction }));
            } else {
                operations.push(Contact.create({ userId: senderId, contactId: receiverId }, { transaction }));
            }
            
            // Reactivar o crear contacto 2
            if (contact2) {
                operations.push(contact2.update({ isDeleted: false, connectedAt: new Date() }, { transaction }));
            } else {
                operations.push(Contact.create({ userId: receiverId, contactId: senderId }, { transaction }));
            }

            await Promise.all(operations);
            await transaction.commit();
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async _getExcludedUserIds(userId) {
        const [existingContacts, pendingRequests] = await Promise.all([
            Contact.findAll({
                where: { userId, isDeleted: false },
                attributes: ['contactId']
            }),
            ContactRequest.findAll({
                where: {
                    [Op.or]: [{ senderId: userId }, { receiverId: userId }],
                    status: 'pending',
                    isDeleted: false
                },
                attributes: ['senderId', 'receiverId']
            })
        ]);

        const contactIds = existingContacts.map(c => c.contactId);
        const requestIds = pendingRequests.flatMap(r => [r.senderId, r.receiverId]);

        return [userId, ...contactIds, ...requestIds];
    }

    _getUserDisplayName(user) {
        if (user.role.key === 'persona') {
            return `${user.firstName} ${user.lastName}`.trim();
        }
        return user.businessProfile?.representative || user.firstName || 'Usuario de hive';
    }

    _getRoleDisplayName(roleKey) {
        const roleNames = {
            persona: 'Persona',
            empresa: 'Empresa',
            parque_industrial: 'Parque Industrial',
            super_admin: 'Administrador'
        };
        return roleNames[roleKey] || 'Usuario';
    }

    /**
     * Obtener plan de suscripción del usuario
     */
    async _getUserPlan(userId) {
        const subscription = await UserSubscription.findOne({
            where: { userId, status: 'active' },
            include: [{
                model: SubscriptionPlan,
                as: 'plan',
                attributes: ['key']
            }]
        });
        
        return subscription?.plan?.key || 'free';
    }

    /**
     * Obtener estados de conexión para múltiples usuarios
     */
    async _getConnectionStatuses(currentUserId, targetUserIds) {
        const statuses = {};
        
        // Obtener contactos existentes
        const contacts = await Contact.findAll({
            where: {
                userId: currentUserId,
                contactId: { [Op.in]: targetUserIds }
            },
            attributes: ['contactId', 'connectedAt']
        });
        
        // Obtener solicitudes existentes
        const requests = await ContactRequest.findAll({
            where: {
                [Op.or]: [
                    { senderId: currentUserId, receiverId: { [Op.in]: targetUserIds } },
                    { senderId: { [Op.in]: targetUserIds }, receiverId: currentUserId }
                ],
                isDeleted: false
            },
            attributes: ['id', 'senderId', 'receiverId', 'status']
        });
        
        // Mapear contactos
        contacts.forEach(contact => {
            statuses[contact.contactId] = {
                status: 'connected',
                connectedAt: contact.connectedAt
            };
        });
        
        // Mapear solicitudes
        requests.forEach(request => {
            const targetId = request.senderId === currentUserId ? request.receiverId : request.senderId;
            if (!statuses[targetId]) {
                statuses[targetId] = {
                    status: request.status,
                    type: request.senderId === currentUserId ? 'sent' : 'received',
                    requestId: request.id
                };
            }
        });
        
        return statuses;
    }
}

export default new ContactService();