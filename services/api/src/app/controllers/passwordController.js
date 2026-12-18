import { Sequelize } from 'sequelize';
import config from '../../database/config.js';
import UserModel from '../../database/models/user.js';
import tokenService from '../services/tokenService.js';
import emailService from '../services/emailService.js';

const env = process.env.NODE_ENV || 'development';
const dbConfig = config[env];
const sequelize = new Sequelize(dbConfig.database, dbConfig.username, dbConfig.password, dbConfig);
const User = UserModel(sequelize, Sequelize.DataTypes);

class PasswordController {
    /**
     * POST /auth/password/forgot - Send password reset email
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    async forgotPassword(req, res) {
        try {
            if (!req.body || !req.body.email) {
                return res.status(400).json({
                    error: 'Bad Request',
                    message: 'Email is required'
                });
            }
            
            const { email } = req.body;
            const normalizedEmail = email.toLowerCase().trim();

            // Find user
            const user = await User.findOne({ where: { email: normalizedEmail } });

            // Check if email exists
            if (!user) {
                return res.status(404).json({
                    error: 'Email Not Found',
                    message: 'No account found with this email address'
                });
            }

            // Check for recent password reset attempts (5 minutes cooldown)
            const recentAttempt = await tokenService.getRecentPasswordResetAttempt(user.id);
            if (recentAttempt) {
                const timeLeft = Math.ceil((recentAttempt.created_at.getTime() + 5 * 60 * 1000 - Date.now()) / 1000 / 60);
                return res.status(429).json({
                    error: 'Too Many Requests',
                    message: `Please wait ${timeLeft} minute(s) before requesting another password reset`,
                    timeLeft: timeLeft
                });
            }

            // Create token and send email
            const resetToken = await tokenService.createPasswordResetToken(user.id);
            await emailService.sendPasswordReset(user.email, resetToken);

            res.status(204).send();
        } catch (error) {
            console.error('Forgot password error:', error);
            res.status(500).json({
                error: 'Internal Server Error',
                message: 'An error occurred processing your request'
            });
        }
    }

    /**
     * POST /auth/password/reset - Reset password with token
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    async resetPassword(req, res) {
        try {
            const { token, newPassword } = req.body;

            // Verify token
            const tokenRecord = await tokenService.verifyAndConsumeToken(token, 'password_reset');
            if (!tokenRecord) {
                return res.status(400).json({
                    error: 'Invalid Token',
                    message: 'Token is invalid or has expired'
                });
            }

            // Update password
            const user = await User.findByPk(tokenRecord.userId);
            if (!user) {
                return res.status(400).json({
                    error: 'Invalid Token',
                    message: 'Token is invalid'
                });
            }

            await user.update({ passwordHash: newPassword }); // Will be hashed by model hook

            res.status(204).send();
        } catch (error) {
            console.error('Reset password error:', error);
            res.status(500).json({
                error: 'Internal Server Error',
                message: 'An error occurred processing your request'
            });
        }
    }
}

export default new PasswordController();