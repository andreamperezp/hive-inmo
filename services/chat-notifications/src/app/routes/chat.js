const router = require("express").Router();
const Chat = require("../controllers/chat");

module.exports = (io) => {
    const chatController = new Chat(io);

    router.post("/create", chatController.create);
    router.get("/get-rooms", chatController.getRooms);
    router.get("/get-room-by-id", chatController.getRoomById);
    router.get("/get-files", chatController.getChatFiles);
    router.get("/get-messages", chatController.getChatMessages);
    router.post("/send-message", chatController.sendMessage);
    router.put("/update-message-status", chatController.updateMessageStatus);
    router.get("/get-latest-chat-message-sent", chatController.getLatestChatMessageSent);

    return router;
}