const express = require("express");
const consultancyController = require("../controllers/consultancy");

const router = express.Router();

// POST /consultancy/chat - Create consultancy chat
router.post("/chat", consultancyController.createConsultancyChat);

// POST /consultancy/message - Send initial consultancy message
router.post("/message", consultancyController.sendConsultancyMessage);

module.exports = router;