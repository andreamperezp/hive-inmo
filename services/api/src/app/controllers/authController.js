import authService from '../services/authService.js';
import googleAuthService from '../services/googleAuthService.js';
import { asyncHandler } from '../utils/errorHandler.js';

class AuthController {
    /**
     * POST /auth/register - Register a new user
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    register = asyncHandler(async (req, res) => {
        const user = await authService.register(req.body);
        res.status(201).json(user);
    });

    /**
     * POST /auth/login - Login user
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    login = asyncHandler(async (req, res) => {
        const { email, password } = req.body;
        const userData = await authService.login({ email, password }, res);
        res.status(200).json(userData);
    });

    /**
     * POST /auth/logout - Logout user
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    async logout(req, res) {
        try {
            if (!req.user || !req.user.userId) {
                return res.status(401).json({
                    error: 'Unauthorized',
                    message: 'User not authenticated'
                });
            }
            
            // Revoke all refresh tokens for the user
            await authService.revokeAllRefreshTokens(req.user.userId);
            
            // Clear cookies with same options as when they were set
            res.clearCookie('accessToken', {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'strict'
            });
            const apiVersion = process.env.VERSION || '1';
            res.clearCookie('refreshToken', {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'strict',
                path: `/api/v${apiVersion}/auth/refresh`
            });
            
            res.status(200).json({ message: 'Logout successful' });
        } catch (error) {
            console.error('Logout error:', error);
            res.status(500).json({
                error: 'Internal Server Error',
                message: 'An error occurred during logout'
            });
        }
    }

    /**
     * POST /auth/google - Google authentication
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    async googleAuth(req, res) {
        try {
            const { idToken } = req.body;
            const loginData = await googleAuthService.authenticateWithGoogle(idToken, res);
            res.status(200).json(loginData);
        } catch (error) {
            console.error('Google auth error:', error);
            
            if (error.message.includes('Invalid token') || error.message.includes('audience')) {
                return res.status(401).json({
                    error: 'Unauthorized',
                    message: 'Invalid Google token'
                });
            }
            
            if (error.code === 'USER_NOT_FOUND' && error.userData) {
                return res.status(404).json({
                    error: 'Account Not Found',
                    message: error.message,
                    googleUserData: {
                        email: error.userData.email,
                        firstName: error.userData.firstName,
                        lastName: error.userData.lastName,
                        avatarUrl: error.userData.avatarUrl
                    }
                });
            }
            
            if (error.message.includes('No account found')) {
                return res.status(404).json({
                    error: 'Account Not Found',
                    message: error.message
                });
            }
            
            res.status(500).json({
                error: 'Internal Server Error',
                message: 'An error occurred during Google authentication'
            });
        }
    }

    /**
     * POST /auth/resend-verification - Resend verification email
     * @param {import('express').Request} req 
     * @param {import('express').Response} res 
     */
    async resendVerification(req, res) {
        try {
            const { permanentToken } = req.body;
            await authService.resendVerificationEmail(permanentToken);
            res.status(200).json({ 
                message: 'Verification email sent'
            });
        } catch (error) {
            console.error('Resend verification error:', error);
            
            if (error.message === 'User not found' || error.message === 'Invalid token') {
                return res.status(404).json({
                    error: 'Not Found',
                    message: 'Invalid token or user not found'
                });
            }
            
            if (error.message === 'Email already verified') {
                return res.status(409).json({
                    error: 'Conflict',
                    message: 'Email already verified'
                });
            }
            
            res.status(500).json({
                error: 'Internal Server Error',
                message: 'An error occurred while sending verification email'
            });
        }
    }
}

export default new AuthController();