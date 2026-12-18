import crypto from 'crypto';
import bcrypt from 'bcrypt';
import { Sequelize } from 'sequelize';
import config from '../../database/config.js';
import UserTokenModel from '../../database/models/userToken.js';
import { TOKEN_CONFIG } from '../config/tokens.js';

const env = process.env.NODE_ENV || 'development';
const dbConfig = config[env];
const sequelize = new Sequelize(dbConfig.database, dbConfig.username, dbConfig.password, dbConfig);

const UserToken = UserTokenModel(sequelize);

class TokenService {
    /**
     * Generate a secure random token
     * @returns {string}
     */
    generateToken() {
        return crypto.randomBytes(32).toString('hex');
    }

    /**
     * Create email verification token
     * @param {string} userId 
     * @returns {Promise<string>}
     */
    async createEmailVerificationToken(userId) {
        // Invalidate previous unused tokens
        await this.invalidatePreviousTokens(userId, 'email_verification');
        
        const token = this.generateToken();
        const tokenHash = await bcrypt.hash(token, 10);
        const expiresAt = new Date(Date.now() + TOKEN_CONFIG.EMAIL_VERIFICATION_EXPIRES_MS);

        await UserToken.create({
            userId,
            tokenHash,
            type: 'email_verification',
            expiresAt
        });

        return token;
    }

    /**
     * Create password reset token
     * @param {string} userId 
     * @returns {Promise<string>}
     */
    async createPasswordResetToken(userId) {
        // Invalidate previous unused tokens
        await this.invalidatePreviousTokens(userId, 'password_reset');
        
        const token = this.generateToken();
        const tokenHash = await bcrypt.hash(token, 10);
        const expiresAt = new Date(Date.now() + TOKEN_CONFIG.PASSWORD_RESET_EXPIRES_MS);

        await UserToken.create({
            userId,
            tokenHash,
            type: 'password_reset',
            expiresAt
        });

        return token;
    }

    /**
     * Check if user has recent password reset attempt (within 5 minutes)
     * @param {string} userId 
     * @returns {Promise<Object|null>}
     */
    async getRecentPasswordResetAttempt(userId) {
        const cooldownTime = new Date(Date.now() - TOKEN_CONFIG.PASSWORD_RESET_COOLDOWN_MS);
        
        return await UserToken.findOne({
            where: {
                userId,
                type: 'password_reset',
                created_at: {
                    [Sequelize.Op.gt]: cooldownTime
                }
            },
            order: [['created_at', 'DESC']]
        });
    }

    /**
     * Verify and consume token
     * @param {string} token 
     * @param {string} type 
     * @returns {Promise<Object|null>}
     */
    async verifyAndConsumeToken(token, type) {
        const tokenRecords = await UserToken.findAll({
            where: {
                type,
                usedAt: null,
                expiresAt: {
                    [Sequelize.Op.gt]: new Date()
                }
            },
            limit: 10,
            order: [['created_at', 'DESC']]
        });

        for (const record of tokenRecords) {
            const isValid = await bcrypt.compare(token, record.tokenHash);
            if (isValid) {
                await record.update({ usedAt: new Date() });
                return record;
            }
        }

        return null;
    }

    /**
     * Create permanent email token (never expires)
     * @param {string} email 
     * @returns {Promise<string>}
     */
    async createPermanentEmailToken(email) {
        const jwt = await import('jsonwebtoken');
        return jwt.default.sign(
            { email, type: 'permanent_email' },
            TOKEN_CONFIG.EMAIL_VERIFICATION_SECRET || process.env.SECRET_JWT_KEY,
            { noTimestamp: true } // No expiration
        );
    }

    /**
     * Verify permanent email token
     * @param {string} token 
     * @returns {Promise<Object>}
     */
    async verifyPermanentEmailToken(token) {
        const jwt = await import('jsonwebtoken');
        try {
            return jwt.default.verify(
                token,
                TOKEN_CONFIG.EMAIL_VERIFICATION_SECRET || process.env.SECRET_JWT_KEY
            );
        } catch (error) {
            throw new Error('Invalid permanent token');
        }
    }

    /**
     * Invalidate previous unused tokens of same type for user
     * @param {string} userId 
     * @param {string} type 
     */
    async invalidatePreviousTokens(userId, type) {
        await UserToken.update(
            { usedAt: new Date() },
            {
                where: {
                    userId,
                    type,
                    usedAt: null
                }
            }
        );
    }
}

export default new TokenService();