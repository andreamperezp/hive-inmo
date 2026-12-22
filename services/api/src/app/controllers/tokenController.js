import jwt from 'jsonwebtoken';
import authService from '../services/authService.js';
import { TOKEN_CONFIG } from '../config/tokens.js';
import { sequelize } from '../../database/connection.js';

// Import models directly using the shared connection
import UserModel from '../../database/models/user.js';
import RoleModel from '../../database/models/role.js';
import BusinessProfileModel from '../../database/models/businessProfile.js';

const User = UserModel(sequelize, sequelize.Sequelize.DataTypes);
const Role = RoleModel(sequelize, sequelize.Sequelize.DataTypes);
const BusinessProfile = BusinessProfileModel(sequelize, sequelize.Sequelize.DataTypes);

// Set up associations
User.belongsTo(Role, { foreignKey: 'roleId', as: 'role' });
Role.hasMany(User, { foreignKey: 'roleId', as: 'users' });
User.hasOne(BusinessProfile, { foreignKey: 'userId', as: 'businessProfile' });
BusinessProfile.belongsTo(User, { foreignKey: 'userId', as: 'user' });

class TokenController {
    /**
     * GET /auth/verify - Verify access token and return user info
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    async verify(req, res) {
        try {
            // Token is already verified by middleware, just return user info
            const { userId } = req.user;
            
            const user = await User.findByPk(userId, {
                attributes: ['id', 'email', 'firstName', 'lastName', 'phone', 'emailVerified', 'isActive', 'roleId', 'province', 'city', 'industry', 'company', 'industrialSectors', 'avatarUrl', 'approvalStatus', 'occupation'],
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
            });

            if (!user) {
                return res.status(404).json({
                    error: 'Not Found',
                    message: 'User not found'
                });
            }

            // Format user data similarly to login response
            let profile = null;
            if (user.role.key === 'persona') {
                profile = {
                    province: user.province,
                    city: user.city,
                    industry: user.industry,
                    company: user.company,
                    industrialSectors: user.industrialSectors
                };
            } else {
                profile = user.businessProfile;
            }

            return res.status(200).json({
                user: {
                    id: user.id,
                    email: user.email,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    phone: user.phone,
                    roleKey: user.role.key,
                    emailVerified: user.emailVerified,
                    isActive: user.isActive,
                    avatarUrl: user.avatarUrl,
                    profile
                }
            });
        } catch (error) {
            console.error('Token verification error:', error);
            res.status(500).json({
                error: 'Internal Server Error',
                message: 'An error occurred during token verification'
            });
        }
    }

    /**
     * POST /auth/refresh - Refresh access token using refresh token with rotation
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    async refresh(req, res) {
        try {
            const oldRefreshToken = req.cookies?.refreshToken;
            if (!oldRefreshToken) {
                return res.status(401).json({
                    error: 'Unauthorized',
                    message: 'Refresh token required'
                });
            }

            // Use auth service to refresh tokens with rotation
            const { accessToken, refreshToken } = await authService.refreshTokens(oldRefreshToken);

            // Set new cookies
            const cookieOptions = {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'strict'
            };

            // Set new access token cookie
            res.cookie('accessToken', accessToken, {
                ...cookieOptions,
                maxAge: TOKEN_CONFIG.ACCESS_TOKEN_EXPIRES_IN,
            });

            // Set new refresh token cookie
            const apiVersion = process.env.VERSION || '1';
            res.cookie('refreshToken', refreshToken, {
                ...cookieOptions,
                maxAge: TOKEN_CONFIG.REFRESH_TOKEN_EXPIRES_MS,
                path: `/`
            });

            return res.status(200).json({
                message: 'Tokens refreshed successfully'
            });
        } catch (error) {
            console.error('Token refresh error:', {
                message: error.message,
                type: error.name
            });
            
            // Handle specific JWT errors
            if (error.message.includes('expired')) {
                return res.status(401).json({
                    error: 'Unauthorized',
                    message: 'Refresh token expired'
                });
            }
            
            if (error.message.includes('Invalid refresh token') || error.message.includes('inactive')) {
                return res.status(401).json({
                    error: 'Unauthorized',
                    message: error.message
                });
            }

            res.status(500).json({
                error: 'Internal Server Error',
                message: 'An error occurred during token refresh'
            });
        }
    }
}

export default new TokenController();