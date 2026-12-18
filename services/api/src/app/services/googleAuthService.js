import { OAuth2Client } from 'google-auth-library';
import { sequelize } from '../../database/connection.js';
import UserModel from '../../database/models/user.js';
import RoleModel from '../../database/models/role.js';
import BusinessProfileModel from '../../database/models/businessProfile.js';
import authService from './authService.js';
import { TOKEN_CONFIG } from '../config/tokens.js';

const User = UserModel(sequelize, sequelize.Sequelize.DataTypes);
const Role = RoleModel(sequelize, sequelize.Sequelize.DataTypes);
const BusinessProfile = BusinessProfileModel(sequelize);

// Set up associations
User.belongsTo(Role, { foreignKey: 'roleId', as: 'role' });
User.hasOne(BusinessProfile, { foreignKey: 'userId', as: 'businessProfile' });

if (!process.env.GOOGLE_CLIENT_ID) {
    throw new Error('GOOGLE_CLIENT_ID environment variable is required');
}

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

class GoogleAuthService {
    /**
     * Verify Google ID token and authenticate user
     * @param {string} idToken - Google ID token
     * @returns {Promise<Object>} User data with tokens
     */
    async authenticateWithGoogle(idToken, res) {
        if (!idToken || typeof idToken !== 'string') {
            throw new Error('Valid Google ID token is required');
        }

        // Verify ID token
        let ticket;
        try {
            ticket = await client.verifyIdToken({
                idToken,
                audience: process.env.GOOGLE_CLIENT_ID
            });
        } catch (error) {
            throw new Error('Invalid Google ID token');
        }

        const payload = ticket.getPayload();
        const { sub: googleSub, email, email_verified, name, picture } = payload;

        // Try to find user by email (Google sub not implemented yet)
        let user = await User.findOne({
            where: { email: email.toLowerCase() },
            include: [
                { model: Role, as: 'role' },
                { model: BusinessProfile, as: 'businessProfile', required: false }
            ]
        });

        if (user) {
            // User exists, update email verification if needed
            if (!user.emailVerified && email_verified) {
                await user.update({ emailVerified: email_verified });
            }
            return this.createLoginResponse(user, res);
        }

        // User not found, create error with user data for registration
        const [firstName, ...lastNameParts] = (name || '').split(' ');
        const newUserData = {
            email: email.toLowerCase(),
            firstName,
            lastName: lastNameParts.join(' ') || '',
            phone: null,
            avatarUrl: picture || null,
            emailVerified: email_verified,
        };

        const error = new Error('No account found with this email. Please register first.');
        error.userData = newUserData;
        error.code = 'USER_NOT_FOUND';
        throw error;
    }

    /**
     * Create login response with tokens using authService
     * @param {Object} user - User instance
     * @param {Object} res - Express response object for setting cookies
     * @returns {Promise<Object>} Login response
     */
    async createLoginResponse(user, res) {
        if (!user || !user.role) {
            throw new Error('User or user role not found');
        }

        // Get profile data based on role (same logic as authService)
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

        // Use authService to generate tokens with proper rotation and cookies
        const { accessToken, refreshToken } = await authService.generateTokenPair(user);

        // Set cookies using same logic as authService
        if (res) {
            const cookieOptions = {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'strict'
            };

            res.cookie('accessToken', accessToken, {
                ...cookieOptions,
                maxAge: TOKEN_CONFIG.ACCESS_TOKEN_EXPIRES_MS
            });

            const apiVersion = process.env.VERSION || '1';
            res.cookie('refreshToken', refreshToken, {
                ...cookieOptions,
                maxAge: TOKEN_CONFIG.REFRESH_TOKEN_EXPIRES_MS,
                path: `/api/v${apiVersion}/auth/refresh`,
            });
        }

        return {
            user: {
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                phone: user.phone,
                roleKey: user.role.key,
                emailVerified: user.emailVerified,
                isActive: user.isActive,
                profile
            },
            loginMethod: 'google'
        };
    }
}

export default new GoogleAuthService();