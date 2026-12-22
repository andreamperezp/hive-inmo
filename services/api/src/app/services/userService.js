import { Op } from 'sequelize';
import dbManager from '../../database/manager.js';
import { formatUserResponse } from '../utils/responseFormatter.js';

const { User, Role, BusinessProfile } = dbManager.models;

class UserService {
    async findUsers(filters) {
        const where = this._buildWhereClause(filters);
        const { limit, offset, page } = this._buildPagination(filters);
        const order = this._buildOrder(filters);

        const { count, rows } = await User.findAndCountAll({
            where,
            limit, offset, order,
            attributes: { exclude: ['passwordHash'] },
            include: [
                { model: Role, as: 'role', attributes: ['id', 'name', 'key'] },
                { model: BusinessProfile, as: 'businessProfile', required: false }
            ]
        });

        return {
            total: count,
            page,
            limit,
            users: rows.map(user => formatUserResponse(user, user.role, user.businessProfile))
        };
    }

    async getUserById(userId) {
        const user = await User.findByPk(userId, {
            attributes: { exclude: ['passwordHash'] },
            include: [
                { model: Role, as: 'role', attributes: ['id', 'name', 'key'] },
                { model: BusinessProfile, as: 'businessProfile', required: false }
            ]
        });

        if (!user) {
            throw new Error('User not found');
        }

        return formatUserResponse(user, user.role, user.businessProfile);
    }

    async getUserProfile(userId) {
        return await this.getUserById(userId);
    }

    async searchUsers(searchTerm, page = 1, limit = 20) {
        const offset = (page - 1) * limit;
        
        const { count, rows } = await User.findAndCountAll({
            where: {
                [Op.or]: [
                    { firstName: { [Op.iLike]: `%${searchTerm}%` } },
                    { lastName: { [Op.iLike]: `%${searchTerm}%` } },
                    { email: { [Op.iLike]: `%${searchTerm}%` } },
                    { company: { [Op.iLike]: `%${searchTerm}%` } }
                ],
                isActive: true
            },
            attributes: { exclude: ['passwordHash'] },
            include: [
                { model: Role, as: 'role', attributes: ['key', 'name'] },
                { model: BusinessProfile, as: 'businessProfile', required: false }
            ],
            limit, offset,
            order: [['firstName', 'ASC']]
        });

        return {
            users: rows.map(user => formatUserResponse(user, user.role, user.businessProfile)),
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: count,
                pages: Math.ceil(count / limit)
            }
        };
    }

    // Métodos helper privados
    _buildWhereClause(filters) {
        const where = {};

        if (filters.email) {
            where.email = { [Op.iLike]: `%${filters.email}%` };
        }
        if (filters.firstName) {
            where.firstName = { [Op.iLike]: `%${filters.firstName}%` };
        }
        if (filters.lastName) {
            where.lastName = { [Op.iLike]: `%${filters.lastName}%` };
        }
        if (filters.province) {
            where.province = { [Op.iLike]: `%${filters.province}%` };
        }
        if (filters.city) {
            where.city = { [Op.iLike]: `%${filters.city}%` };
        }
        if (filters.roleId) {
            where.roleId = filters.roleId;
        }
        if (filters.isActive !== undefined) {
            where.isActive = filters.isActive === 'true';
        }

        return where;
    }

    _buildPagination(filters) {
        const limit = Math.max(parseInt(filters.limit) || 20, 1);
        const page = Math.max(parseInt(filters.page) || 1, 1);
        const offset = (page - 1) * limit;

        return { limit, offset, page };
    }

    _buildOrder(filters) {
        if (filters.sort) {
            const [field, dir] = filters.sort.split(':');
            return [[field, dir?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC']];
        }
        return [['created_at', 'DESC']];
    }

    /**
     * Obtener un usuario específico para chat
     */
    async getUserForChat(securityParam, userId) {
        // Validar parámetro de seguridad desde .env
        if (!securityParam) {
            throw new Error('Parámetro de seguridad faltante');
        }

        // Validar formato UUID
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(userId)) {
            throw new Error('Invalid user ID format');
        }

        const user = await User.findOne({
            where: {
                id: userId,
                isActive: true
            },
            attributes: ['id', 'firstName', 'lastName', 'avatarUrl', 'approvalStatus', 'occupation', 'email'],
            include: [{
                model: Role,
                as: 'role',
                attributes: ['key']
            }]
        });

        if (!user) {
            return null; // Retornar null en lugar de lanzar error
        }

        return {
            id: user.id,
            name: user.lastName ? `${user.firstName} ${user.lastName}` : user.firstName,
            avatarUrl: user.avatarUrl,
            email: user.email,
            role: user.role.key
        };
    }

    /**
     * Obtener todos los admins para chat
     */
    async getAdminsForChat(securityParam) {
        // Validar parámetro de seguridad desde .env     
        if (!securityParam) {
            throw new Error('Parámetro de seguridad faltante');
        }
        const admins = await User.findAll({
            include: [{
                model: Role,
                as: 'role',
                where: { key: 'super_admin' },
                attributes: ['key', 'name']
            }],
            where: {
                isActive: true,
                isDeleted: false,
                emailVerified: true
            },
            attributes: ['id', 'firstName', 'lastName', 'email', 'avatarUrl', 'approvalStatus', 'occupation'],
            order: [['firstName', 'ASC']]
        });

        return admins.map(admin => ({
            id: admin.id,
            name: admin.lastName ? `${admin.firstName} ${admin.lastName}` : admin.firstName,
            avatarUrl: admin.avatarUrl,
            role: admin.role.key
        }));
    }
}

export default new UserService();