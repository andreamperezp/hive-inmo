const router = require("express").Router();

const chatRouter = require("./chat");
const notificationRouter = require("./notification");
const consultancyRouter = require("./consultancy");

module.exports = (io) => {
    router.use("/chat", chatRouter(io));
    router.use("/notifications", notificationRouter(io));
    router.use("/consultancy", consultancyRouter);

    return router;
}