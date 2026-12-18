const db = require("@/database/models");
const { DEFAULT_PREFERENCES, validatePreferences } = require("../utils/notificationPreferences");

class NotificationPreferencesController {
    /**
     * GET /notifications/preferences - Obtener preferencias del usuario
     */
    getPreferences = async (req, res) => {
        try {
            const { userId } = req.query;

            if (!userId) {
                return res.status(400).json({ error: 'userId is required' });
            }

            let preferences = await db.NotificationPreferences.findOne({
                where: { user_id: userId }
            });

            // Si no existen preferencias, crear con valores por defecto
            if (!preferences) {
                preferences = await db.NotificationPreferences.create({
                    user_id: userId,
                    preferences: DEFAULT_PREFERENCES
                });
            }

            res.status(200).json({
                userId: preferences.user_id,
                preferences: preferences.preferences,
                updatedAt: preferences.updated_at
            });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * PUT /notifications/preferences - Actualizar preferencias
     */
    updatePreferences = async (req, res) => {
        try {
            const { userId } = req.query;
            const { preferences } = req.body;

            if (!userId || !preferences) {
                return res.status(400).json({ error: 'userId (query) and preferences (body) are required' });
            }

            if (!validatePreferences(preferences)) {
                return res.status(422).json({ 
                    error: 'Invalid preferences format',
                    message: 'Each preference must be a boolean value'
                });
            }

            const [userPreferences, created] = await db.NotificationPreferences.findOrCreate({
                where: { user_id: userId },
                defaults: {
                    user_id: userId,
                    preferences: preferences
                }
            });

            if (!created) {
                await userPreferences.update({ preferences });
            }

            res.status(200).json({
                message: 'Preferences updated successfully',
                userId: userPreferences.user_id,
                preferences: userPreferences.preferences,
                updatedAt: userPreferences.updated_at
            });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    /**
     * POST /notifications/preferences/reset - Restablecer preferencias por defecto
     */
    resetPreferences = async (req, res) => {
        try {
            const { userId } = req.query;

            if (!userId) {
                return res.status(400).json({ error: 'userId is required' });
            }

            const [userPreferences] = await db.NotificationPreferences.findOrCreate({
                where: { user_id: userId },
                defaults: {
                    user_id: userId,
                    preferences: DEFAULT_PREFERENCES
                }
            });

            await userPreferences.update({ preferences: DEFAULT_PREFERENCES });

            res.status(200).json({
                message: 'Preferences reset to default successfully',
                userId: userPreferences.user_id,
                preferences: userPreferences.preferences,
                updatedAt: userPreferences.updated_at
            });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }
}

module.exports = NotificationPreferencesController;