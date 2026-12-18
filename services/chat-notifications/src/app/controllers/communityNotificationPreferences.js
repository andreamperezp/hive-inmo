const db = require("@/database/models");
const { DEFAULT_COMMUNITY_PREFERENCES, validateCommunityPreferences } = require("../utils/communityNotificationPreferences");

class CommunityNotificationPreferencesController {
    /**
     * GET /notifications/community-preferences - Obtener preferencias de una comunidad específica
     */
    getPreferences = async (req, res) => {
        try {
            const { userId, communityId } = req.query;

            if (!userId || !communityId) {
                return res.status(400).json({ error: 'userId and communityId are required' });
            }

            let preferences = await db.CommunityNotificationPreferences.findOne({
                where: { user_id: userId, community_id: communityId }
            });

            // Si no existen preferencias, crear con valores por defecto
            if (!preferences) {
                preferences = await db.CommunityNotificationPreferences.create({
                    user_id: userId,
                    community_id: communityId,
                    preferences: DEFAULT_COMMUNITY_PREFERENCES
                });
            }

            res.status(200).json({
                userId: preferences.user_id,
                communityId: preferences.community_id,
                preferences: preferences.preferences,
                updatedAt: preferences.updated_at
            });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * PUT /notifications/community-preferences - Actualizar preferencias de una comunidad
     */
    updatePreferences = async (req, res) => {
        try {
            const { userId, communityId } = req.query;
            const { preferences } = req.body;

            if (!userId || !communityId || !preferences) {
                return res.status(400).json({ error: 'userId, communityId (query) and preferences (body) are required' });
            }

            if (!validateCommunityPreferences(preferences)) {
                return res.status(422).json({ 
                    error: 'Invalid preferences format',
                    message: 'Each preference must be a boolean value'
                });
            }

            const [userPreferences, created] = await db.CommunityNotificationPreferences.findOrCreate({
                where: { user_id: userId, community_id: communityId },
                defaults: {
                    user_id: userId,
                    community_id: communityId,
                    preferences: preferences
                }
            });

            if (!created) {
                await userPreferences.update({ preferences });
            }

            res.status(200).json({
                message: 'Community preferences updated successfully',
                userId: userPreferences.user_id,
                communityId: userPreferences.community_id,
                preferences: userPreferences.preferences,
                updatedAt: userPreferences.updated_at
            });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * POST /notifications/community-preferences/reset - Restablecer preferencias por defecto
     */
    resetPreferences = async (req, res) => {
        try {
            const { userId, communityId } = req.query;

            if (!userId || !communityId) {
                return res.status(400).json({ error: 'userId and communityId are required' });
            }

            const [userPreferences] = await db.CommunityNotificationPreferences.findOrCreate({
                where: { user_id: userId, community_id: communityId },
                defaults: {
                    user_id: userId,
                    community_id: communityId,
                    preferences: DEFAULT_COMMUNITY_PREFERENCES
                }
            });

            await userPreferences.update({ preferences: DEFAULT_COMMUNITY_PREFERENCES });

            res.status(200).json({
                message: 'Community preferences reset to default successfully',
                userId: userPreferences.user_id,
                communityId: userPreferences.community_id,
                preferences: userPreferences.preferences,
                updatedAt: userPreferences.updated_at
            });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }
}

module.exports = CommunityNotificationPreferencesController;