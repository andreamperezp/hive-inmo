const router = require("express").Router();
const NotificationController = require("../controllers/notification");
const NotificationPreferencesController = require("../controllers/notificationPreferences");
const CommunityNotificationPreferencesController = require("../controllers/communityNotificationPreferences");

module.exports = (io) => {
    const notificationController = new NotificationController();
    const preferencesController = new NotificationPreferencesController();
    const communityPreferencesController = new CommunityNotificationPreferencesController();

    // Pasar io al controller para WebSocket
    router.use((req, res, next) => {
        req.io = io;
        next();
    });

    // Endpoints de notificaciones
    router.get("/", notificationController.getNotifications);
    router.get("/unread-count", notificationController.getUnreadCount);
    router.put("/read-all", notificationController.markAllAsRead);
    router.put("/:id/read", notificationController.markAsRead);
    router.delete("/:id", notificationController.deleteNotification);
    router.delete("/", notificationController.deleteAllNotifications);
    
    // ✅ ÚNICO ENDPOINT para crear notificaciones
    router.post("/", notificationController.createNotification);

    // Endpoints de preferencias de notificaciones
    router.get("/preferences", preferencesController.getPreferences);
    router.put("/preferences", preferencesController.updatePreferences);
    router.post("/preferences/reset", preferencesController.resetPreferences);

    // Endpoints de preferencias de comunidad
    router.get("/community-preferences", communityPreferencesController.getPreferences);
    router.put("/community-preferences", communityPreferencesController.updatePreferences);
    router.post("/community-preferences/reset", communityPreferencesController.resetPreferences);

    return router;
};