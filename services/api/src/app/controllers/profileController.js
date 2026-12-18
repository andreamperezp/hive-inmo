import profileService from '../services/profileService.js';
import bcrypt from 'bcrypt';
import uploadToS3 from '../middlewares/uploadToS3.js';
import { asyncHandler } from '../utils/errorHandler.js';

class ProfileController {
    /**
     * GET /profile/me - Get own profile
     */
    getMyProfile = asyncHandler(async (req, res) => {
        const { userId } = req.user;
        const profile = await profileService.getFullUserProfile(userId);
        
        if (!profile) {
            return res.status(404).json({
                error: 'Not Found',
                message: 'Profile not found'
            });
        }

        res.status(200).json(profile);
    });

    /**
     * GET /profile/:id - Get user profile by ID
     */
    getUserProfile = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const observerId = req.user?.userId; // Usuario autenticado que observa
        const profile = await profileService.getPublicUserProfile(id, observerId);
        
        if (!profile) {
            return res.status(404).json({
                error: 'Not Found',
                message: 'User not found'
            });
        }

        res.status(200).json(profile);
    });

    /**
     * PUT /profile/me - Update profile
     */
    updateProfile = asyncHandler(async (req, res) => {
        const { userId } = req.user;
        const updateData = req.body;
        
        const updatedProfile = await profileService.updateUserProfile(userId, updateData);
        
        res.status(200).json({
            message: 'Profile updated successfully',
            profile: updatedProfile
        });
    });

    /**
     * PATCH /profile/me/avatar - Change avatar
     */
    changeAvatar = asyncHandler(async (req, res) => {
        const { userId } = req.user;
        const { avatarFile } = req.body;
        
        if (!avatarFile) {
            return res.status(422).json({
                error: 'Validation Error',
                message: 'Avatar file is required'
            });
        }

        const avatarUrl = await uploadToS3('avatars', avatarFile, `${userId}-avatar`);
        await profileService.updateAvatar(userId, avatarUrl);
        
        res.status(200).json({
            message: 'Avatar updated successfully',
            avatarUrl
        });
    });

    /**
     * PATCH /profile/me/banner - Change banner
     */
    changeBanner = asyncHandler(async (req, res) => {
        const { userId } = req.user;
        const { bannerFile } = req.body;
        
        if (!bannerFile) {
            return res.status(422).json({
                error: 'Validation Error',
                message: 'Banner file is required'
            });
        }

        const bannerUrl = await uploadToS3('banners', bannerFile, `${userId}-banner`);
        await profileService.updateBanner(userId, bannerUrl);
        
        res.status(200).json({
            message: 'Banner updated successfully',
            bannerUrl
        });
    });

    /**
     * PATCH /profile/me/password - Change password
     */
    changePassword = asyncHandler(async (req, res) => {
        const { userId } = req.user;
        const { currentPassword, newPassword } = req.body;
        
        await profileService.changePassword(userId, currentPassword, newPassword);
        
        res.status(200).json({
            message: 'Password changed successfully'
        });
    });

    /**
     * PATCH /profile/me/email - Request email change
     */
    requestEmailChange = asyncHandler(async (req, res) => {
        const { userId } = req.user;
        const { email } = req.body;
        
        await profileService.requestEmailChange(userId, email);
        
        res.status(200).json({
            message: 'Email change verification sent to new email address'
        });
    });

    /**
     * GET /profile/me/email/verify/:token - Verify email change
     */
    verifyEmailChange = asyncHandler(async (req, res) => {
        const { token } = req.params;
        
        const result = await profileService.verifyEmailChangeByToken(token);
        
        res.status(200).json({
            message: 'Email updated successfully',
            email: result.email
        });
    });

    /**
     * GET /profile/me/stats - Get user statistics
     */
    getUserStats = asyncHandler(async (req, res) => {
        const { userId } = req.user;
        const stats = await profileService.getUserStats(userId);
        
        res.status(200).json(stats);
    });
}

export default new ProfileController();