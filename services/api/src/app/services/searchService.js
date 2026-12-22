import { Op } from 'sequelize';
import dbManager from '../../database/manager.js';
import { formatContactUserResponse, formatPostResponse, formatCommunityResponse } from '../utils/responseFormatter.js';

const { User, Role, BusinessProfile, Post, Community, CommunityRequest, Contact, ContactRequest } = dbManager.models;

class SearchService {
    /**
     * Búsqueda general que incluye usuarios, posts y comunidades
     */
    async globalSearch(query, userId = null) {
        if (!query || query.trim().length < 1) {
            throw new Error('Search query must be at least 1 character long');
        }

        const searchTerm = query.trim();
        
        const [users, posts, communities] = await Promise.all([
            this._searchUsers(searchTerm, userId),
            this._searchPosts(searchTerm, userId),
            this._searchCommunities(searchTerm, userId)
        ]);

        // Separar usuarios por rol
        const people = users.filter(user => user.role.key === 'persona');
        const companies = users.filter(user => user.role.key === 'empresa');
        const industrialParks = users.filter(user => user.role.key === 'parque_industrial');

        return {
            data: {
                people,
                companies,
                industrial_parks: industrialParks,
                posts,
                communities
            },
            summary: {
                people: people.length,
                companies: companies.length,
                industrial_parks: industrialParks.length,
                posts: posts.length,
                communities: communities.length,
                total: people.length + companies.length + industrialParks.length + posts.length + communities.length
            }
        };
    }

    /**
     * Buscar usuarios
     */
    async _searchUsers(searchTerm, currentUserId = null) {
        const { rows } = await User.findAndCountAll({
            where: {
                [Op.or]: [
                    { firstName: { [Op.iLike]: `%${searchTerm}%` } },
                    { lastName: { [Op.iLike]: `%${searchTerm}%` } },
                    { company: { [Op.iLike]: `%${searchTerm}%` } },
                    { industry: { [Op.iLike]: `%${searchTerm}%` } },
                    { email: { [Op.iLike]: `%${searchTerm}%` } }
                ],
                isActive: true,
                emailVerified: true
            },
            include: [
                { model: Role, as: 'role', attributes: ['key'] },
                { model: BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
            ],
            order: [['firstName', 'ASC']]
        });

        const userIds = rows.map(user => user.id);
        
        const [contactCounts, connectionStatuses] = await Promise.all([
            // Obtener conteo de contactos
            Contact.findAll({
                where: { userId: { [Op.in]: userIds } },
                attributes: ['userId', [dbManager.sequelize.fn('COUNT', dbManager.sequelize.col('contact_id')), 'contactCount']],
                group: ['userId'],
                raw: true
            }),
            // Obtener estados de conexión si hay usuario actual
            currentUserId ? this._getConnectionStatuses(currentUserId, userIds) : Promise.resolve({})
        ]);

        const contactCountMap = contactCounts.reduce((acc, item) => {
            acc[item.userId] = parseInt(item.contactCount);
            return acc;
        }, {});

        return rows.map(user => {
            const formatted = formatContactUserResponse(user);
            formatted.contactsCount = contactCountMap[user.id] || 0;
            
            // Agregar estado de conexión si hay usuario actual
            if (currentUserId && user.id !== currentUserId) {
                formatted.connectionStatus = connectionStatuses[user.id] || { status: 'none' };
            }
            
            return formatted;
        });
    }

    /**
     * Buscar posts (generales y de comunidades donde el usuario pertenece)
     */
    async _searchPosts(searchTerm, userId) {
        let communityIds = [];
        
        // Si hay usuario, obtener comunidades donde pertenece
        if (userId) {
            const [createdCommunities, memberRequests] = await Promise.all([
                Community.findAll({ 
                    where: { creatorId: userId, isActive: true }, 
                    attributes: ['id'] 
                }),
                CommunityRequest.findAll({ 
                    where: { userId, status: 'approved' }, 
                    attributes: ['communityId'] 
                })
            ]);
            
            communityIds = [
                ...createdCommunities.map(c => c.id),
                ...memberRequests.map(r => r.communityId)
            ];
        }

        // Construir condiciones de búsqueda
        const postWhere = {
            content: { [Op.iLike]: `%${searchTerm}%` },
            isDeleted: false,
            approvalStatus: 'approved',
            [Op.or]: [
                { visibility: 'public', communityId: null }, // Posts públicos generales
                ...(communityIds.length > 0 ? [{ communityId: { [Op.in]: communityIds } }] : []) // Posts de comunidades donde pertenece
            ]
        };

        const { rows } = await Post.findAndCountAll({
            where: postWhere,
            include: [
                { 
                    model: User, 
                    as: 'author', 
                    attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'] 
                },
                {
                    model: Community,
                    as: 'community',
                    attributes: ['id', 'name'],
                    required: false
                }
            ],
            order: [['created_at', 'DESC']]
        });

        return rows.map(post => {
            const formattedPost = formatPostResponse(post, post.author);
            // Agregar información de comunidad si existe
            if (post.community) {
                formattedPost.community = {
                    id: post.community.id,
                    name: post.community.name
                };
            }
            return formattedPost;
        });
    }

    /**
     * Buscar comunidades
     */
    async _searchCommunities(searchTerm, userId) {
        const communityWhere = {
            [Op.or]: [
                { name: { [Op.iLike]: `%${searchTerm}%` } },
                { sector: { [Op.iLike]: `%${searchTerm}%` } },
                { bio: { [Op.iLike]: `%${searchTerm}%` } }
            ],
            isActive: true
        };

        const { rows } = await Community.findAndCountAll({
            where: communityWhere,
            order: [['created_at', 'DESC']]
        });

        // Obtener datos del creador por separado
        const creatorIds = rows.map(c => c.creatorId);
        const [creators, requests] = await Promise.all([
            User.unscoped().findAll({
                where: { id: creatorIds },
                attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation'],
                include: [
                    { model: Role, as: 'role', attributes: ['key', 'name'] },
                    { model: BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
                ]
            }),
            CommunityRequest.findAll({
                where: { 
                    communityId: { [Op.in]: rows.map(c => c.id) },
                    status: 'approved'
                },
                attributes: ['communityId']
            })
        ]);

        const creatorMap = creators.reduce((acc, creator) => {
            acc[creator.id] = creator;
            return acc;
        }, {});

        const requestsMap = requests.reduce((acc, req) => {
            acc[req.communityId] = (acc[req.communityId] || 0) + 1;
            return acc;
        }, {});


        if (rows.length === 0) {
            return [];
        }

        return rows.map(community => {
            const creator = creatorMap[community.creatorId];
            const membersCount = (requestsMap[community.id] || 0) + 1;
            const formatted = formatCommunityResponse(community, creator);
            return {
                ...formatted,
                membersCount
            };
        });
    }

    /**
     * Búsqueda rápida de sugerencias (4 resultados máximo)
     */
    async searchSuggestions(query, userId = null) {
        const results = [];
        
        if (!query || query.trim().length < 1) {
            // Sin query: traer 1 resultado aleatorio de cada tipo
            const [users, communities] = await Promise.all([
                this._getRandomUsers(),
                this._getRandomCommunities()
            ]);
            
            // 1 persona, 1 empresa, 1 parque industrial, 1 comunidad
            const persona = users.find(u => u.role.key === 'persona');
            const empresa = users.find(u => u.role.key === 'empresa');
            const parque = users.find(u => u.role.key === 'parque_industrial');
            const community = communities[0];
            
            if (persona) results.push({ ...persona, type: 'persona' });
            if (empresa) results.push({ ...empresa, type: 'empresa' });
            if (parque) results.push({ ...parque, type: 'parque_industrial' });
            if (community) results.push({ ...community, type: 'community' });
        } else {
            // Con query: buscar y tomar 1 de cada tipo
            const searchTerm = query.trim();
            const [users, communities] = await Promise.all([
                this._searchUsersSuggestions(searchTerm),
                this._searchCommunitiesSuggestions(searchTerm)
            ]);
            
            // Tomar 1 de cada tipo
            const persona = users.find(u => u.role.key === 'persona');
            const empresa = users.find(u => u.role.key === 'empresa');
            const parque = users.find(u => u.role.key === 'parque_industrial');
            const community = communities[0];
            
            if (persona) results.push({ ...persona, type: 'persona' });
            if (empresa) results.push({ ...empresa, type: 'empresa' });
            if (parque) results.push({ ...parque, type: 'parque_industrial' });
            if (community) results.push({ ...community, type: 'community' });
        }

        return {
            data: results,
            summary: {
                total: results.length
            }
        };
    }

    /**
     * Buscar usuarios para sugerencias (optimizado)
     */
    async _searchUsersSuggestions(searchTerm) {
        const { rows } = await User.findAndCountAll({
            where: {
                [Op.or]: [
                    { firstName: { [Op.iLike]: `%${searchTerm}%` } },
                    { lastName: { [Op.iLike]: `%${searchTerm}%` } },
                    { company: { [Op.iLike]: `%${searchTerm}%` } }
                ],
                isActive: true,
                emailVerified: true
            },
            include: [
                { model: Role, as: 'role', attributes: ['key'] },
                { model: BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
            ],
            limit: 10,
            order: [['firstName', 'ASC']]
        });

        return rows.map(formatContactUserResponse);
    }

    /**
     * Obtener usuarios aleatorios para sugerencias sin query
     */
    async _getRandomUsers() {
        const { rows } = await User.findAndCountAll({
            where: {
                isActive: true,
                emailVerified: true
            },
            include: [
                { model: Role, as: 'role', attributes: ['key'] },
                { model: BusinessProfile, as: 'businessProfile', attributes: ['representative'], required: false }
            ],
            limit: 10,
            order: [['created_at', 'DESC']]
        });

        return rows.map(formatContactUserResponse);
    }

    /**
     * Buscar comunidades para sugerencias (optimizado)
     */
    async _searchCommunitiesSuggestions(searchTerm) {
        const { rows } = await Community.findAndCountAll({
            where: {
                [Op.or]: [
                    { name: { [Op.iLike]: `%${searchTerm}%` } },
                    { sector: { [Op.iLike]: `%${searchTerm}%` } }
                ],
                isActive: true
            },
            limit: 1,
            order: [['created_at', 'DESC']]
        });

        if (rows.length === 0) {
            return [];
        }

        return this._formatCommunities(rows);
    }

    /**
     * Obtener comunidades aleatorias para sugerencias sin query
     */
    async _getRandomCommunities() {
        const { rows } = await Community.findAndCountAll({
            where: {
                isActive: true
            },
            limit: 1,
            order: [['created_at', 'DESC']]
        });

        if (rows.length === 0) {
            return [];
        }

        return this._formatCommunities(rows);
    }

    /**
     * Formatear comunidades con datos del creador
     */
    async _formatCommunities(communities) {
        const creatorIds = communities.map(c => c.creatorId);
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

        return communities.map(community => {
            const creator = creatorMap[community.creatorId];
            const formatted = formatCommunityResponse(community, creator);
            return {
                ...formatted,
                membersCount: 1
            };
        });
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

export default new SearchService();