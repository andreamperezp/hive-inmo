import { Sequelize } from 'sequelize';
import config from '../../database/config.js';
import UserModel from '../../database/models/user.js';
import tokenService from '../services/tokenService.js';

const env = process.env.NODE_ENV || 'development';
const dbConfig = config[env];
const sequelize = new Sequelize(dbConfig.database, dbConfig.username, dbConfig.password, dbConfig);
const User = UserModel(sequelize, Sequelize.DataTypes);

class VerificationController {
    /**
     * POST /auth/verify-email - Verify email with token
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    async verifyEmail(req, res) {
        try {
            const { token } = req.body;

            // Verify token
            const tokenRecord = await tokenService.verifyAndConsumeToken(token, 'email_verification');
            if (!tokenRecord) {
                return res.status(400).json({
                    error: 'Invalid Token',
                    message: 'Token is invalid or has expired'
                });
            }

            // Update user email verification status
            const user = await User.findByPk(tokenRecord.userId);
            if (!user) {
                return res.status(400).json({
                    error: 'Invalid Token',
                    message: 'Token is invalid'
                });
            }

            await user.update({ emailVerified: true });

            res.status(200).json({
                message: 'Email verified successfully',
                emailVerified: true
            });
        } catch (error) {
            console.error('Email verification error:', error);
            res.status(500).json({
                error: 'Internal Server Error',
                message: 'An error occurred during verification'
            });
        }
    }
}

export default new VerificationController();