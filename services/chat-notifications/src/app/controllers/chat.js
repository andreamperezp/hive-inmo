const { default: axios } = require("axios");
const { Op } = require("sequelize");
const db = require("@/database/models");
const uploadToS3 = require("../middlewares/uploadToS3");
const chatSecurityKey = process.env.CHAT_SECURITY_KEY || "chat-access-2024";

/**
 * Chat controller
 * 
 * @param {import("socket.io").Socket} io - Socket io
 */
class Chat {
    /** @type {import("socket.io").Socket} */
    #socket;

    constructor(io) {
        this.#socket = io;
    };

    /**
     * Create chat room
     * 
     * @param {import("express").Request} req - Express resquest
     * @param {import("express").Response} res - Express response
     */
    create = async (req, res) => {
        try {
            const data = req.body;

            const checkIfChatExists = await db.Chat.findOne({
                where: {
                    [Op.or]: [
                        { user1: data.user1, user2: data.user2 },
                        { user1: data.user2, user2: data.user1 }
                    ]
                }
            });

            if (checkIfChatExists) {
                return res.status(200).send("Ya existe un chat entre estos usuarios");
            }

            const result = await db.Chat.create({
                user1: data.user1,
                user2: data.user2,
                is_with_admin: data.isWithAdmin,
                is_admin_consultant: data.isAdminConsultant
            });

            res.status(201).send(result);
        } catch (error) {
            res.status(500).send(error.message);
        }
    }

    /**
     * Get chat rooms
     * 
     * @param {import("express").Request} req - Express resquest
     * @param {import("express").Response} res - Express response
     */
    getRooms = async (req, res) => {
        try {
            const data = req.query;

            const allChats = await db.Chat.findAll({
                where: {
                    [Op.or]: {
                        user1: data.userId,
                        user2: data.userId
                    }
                },
                attributes: {
                    exclude: ["updated_at"]
                },
                include: [
                    {
                        model: db.ChatMessage,
                        as: "messages",
                        attributes: ["id", "message", "created_at"],
                        limit: 1,
                        order: [["created_at", "DESC"]],
                        include: [
                            {
                                model: db.ChatFile,
                                as: "file",
                                attributes: ["id"]
                            }
                        ]
                    }
                ],
                order: [["updated_at", "DESC"]]
            });

            const chatIds = allChats.map(chat => chat.id);
            const totalUnreadMessages = await db.ChatMessage.count({
                where: {
                    chat_id: { [Op.in]: chatIds },
                    is_read: false,
                    [Op.not]: { author_id: data.userId }
                }
            });

            const filteredChats = (
                await Promise.all(
                    allChats.map(async (chat) => {
                        const otherUserId = data.userId === chat.user1 ? chat.user2 : chat.user1;
                        try {
                            const res = await axios.get(`${process.env.MAIN_API_URL}/users/get-users-chat`, {
                                params: {
                                    security: chatSecurityKey,
                                    id: otherUserId
                                }
                            });

                            if (data.role && res.data.user.role !== data.role) {
                                return null;
                            }

                            chat.dataValues.withUser = res.data.user;
                        } catch (error) {
                            // Manejar el error adecuadamente y registrar para trazabilidad
                            console.error(`Error Chat GetRooms al obtener datos del usuario ${otherUserId}:`, error.message);
                            // TUDO: Manejar el error adecuadamente
                            // Temporalmente, asignar un usuario genérico si la llamada falla
                            chat.dataValues.withUser = {
                                id: otherUserId,
                                name: 'Usuario no disponible',
                                avatarUrl: null,
                                role: 'unknown'
                            };
                        }

                        const unreadCount = await db.ChatMessage.count({
                            where: {
                                chat_id: chat.id,
                                is_read: false,
                                [Op.not]: { author_id: data.userId }
                            }
                        });

                        chat.dataValues.unreadMessages = unreadCount;

                        return chat;
                    })
                )
            ).filter((chat) => chat !== null);

            const orderedChats = filteredChats.sort((a, b) => {
                const dateA = a.messages.length > 0 ? new Date(a.messages[0].created_at) : new Date(a.created_at);
                const dateB = b.messages.length > 0 ? new Date(b.messages[0].created_at) : new Date(b.created_at);
                return dateB - dateA;
            });

            const count = orderedChats.length;
            const start = (data.page - 1) * data.pageSize;
            const end = start + data.pageSize;
            const rows = orderedChats.slice(start, end);

            const payload = { count, rows, totalUnreadMessages };

            res.status(200).send(payload);
        } catch (error) {
            res.status(500).send(error.message);
        }
    }

    /**
     * Get chat room by id
     * 
     * @param {import("express").Request} req - Express resquest
     * @param {import("express").Response} res - Express response
     */
    getRoomById = async (req, res) => {
        try {
            const { chatId, userId } = req.query;

            const chat = await db.Chat.findOne({
                where: {
                    id: chatId
                },
                attributes: {
                    exclude: ["updated_at"]
                },
                include: [
                    {
                        model: db.ChatMessage,
                        as: "messages",
                        attributes: ["id", "message", "created_at"],
                        limit: 1,
                        order: [["created_at", "DESC"]],
                        include: [
                            {
                                model: db.ChatFile,
                                as: "file",
                                attributes: ["id"]
                            }
                        ]
                    }
                ]
            });

            if (!chat) return res.status(404).send({ message: "Chat not found" });

            const otherUserId = userId === chat.user1 ? chat.user2 : chat.user1;

            try {
                const userRes = await axios.get(`${process.env.MAIN_API_URL}/users/get-users-chat`, {
                    params: {
                        security: chatSecurityKey,
                        id: otherUserId
                    }
                });

                chat.dataValues.withUser = userRes.data.user;
            } catch (err) {
                chat.dataValues.withUser = null;
            }

            const unreadMessages = await db.ChatMessage.count({
                where: {
                    chat_id: chat.id,
                    is_read: false,
                    [Op.not]: {
                        author_id: userId
                    }
                }
            });

            const totalUnreadMessages = await db.ChatMessage.count({
                where: {
                    is_read: false,
                    [Op.not]: {
                        author_id: userId
                    }
                },
                include: [
                    {
                        model: db.Chat,
                        as: "chat",
                        required: true,
                        where: {
                            [Op.or]: [
                                { user1: userId },
                                { user2: userId }
                            ]
                        }
                    }
                ]
            });

            const chatJson = chat.toJSON();
            chatJson.unreadMessages = unreadMessages;

            const payload = {
                chat: chatJson,
                totalUnreadMessages
            }

            res.status(200).send(payload);
        } catch (error) {
            res.status(500).send(error.message);
        }
    }

    /**
     * Get chat files
     * 
     * @param {import("express").Request} req - Express resquest
     * @param {import("express").Response} res - Express response
     */
    getChatFiles = async (req, res) => {
        try {
            const data = req.query;

            const page = data.page;
            const pageSize = data.pageSize;
            const offset = (page - 1) * pageSize;

            const result = await db.ChatFile.findAndCountAll({
                where: {
                    chat_id: data.chatId
                },
                attributes: ["id", "url", "weight_mb"],
                order: [["created_at", "DESC"]],
                limit: pageSize,
                offset: offset
            });

            res.status(200).send(result);
        } catch (error) {
            res.status(500).send(error.message);
        }
    }

    /**
     * Get chat messages
     * 
     * @param {import("express").Request} req - Express resquest
     * @param {import("express").Response} res - Express response
     */
    getChatMessages = async (req, res) => {
        try {
            const data = req.query;

            const page = data.page;
            const pageSize = data.pageSize;
            const offset = (page - 1) * pageSize;

            const result = await db.ChatMessage.findAndCountAll({
                where: {
                    chat_id: data.chatId
                },
                include: [
                    {
                        model: db.ChatFile,
                        as: "file",
                        attributes: ["url", "weight_mb"]
                    },
                    {
                        model: db.ChatMessage,
                        as: "replyTo",
                        attributes: ["id", "message"],
                        include: [
                            {
                                model: db.ChatFile,
                                as: "file",
                                attributes: ["url", "weight_mb"]
                            }
                        ]
                    }
                ],
                limit: pageSize,
                offset: offset,
                order: [["created_at", "DESC"]]
            });

            if (result.rows.length > 0) {
                result.rows = result.rows.reverse();
            }

            res.status(200).send(result);
        } catch (error) {
            res.status(500).send(error.message);
        }
    }

    /**
     * Create a message
     * 
     * @param {import("express").Request} req - Express resquest
     * @param {import("express").Response} res - Express response
     */
    sendMessage = async (req, res) => {
        const t = await db.sequelize.transaction();

        try {
            const data = req.body;

            const newMessage = await db.ChatMessage.create({
                chat_id: data.chatId,
                author_id: data.userId,
                message: data.message,
                reply_msg_id: data.replyMsgId || null
            }, { transaction: t });

            const result = newMessage.toJSON();

            if (data.file && data.fileName) {
                const fileUrl = await uploadToS3("Chat", data.file, data.fileName);

                const newFile = await db.ChatFile.create({
                    chat_id: data.chatId,
                    message_id: newMessage.id,
                    url: fileUrl,
                    weight_mb: data.weightMb
                }, { transaction: t });

                result.file = newFile;
            }

            if (data.replyMsgId) {
                const replyMessage = await db.ChatMessage.findOne({
                    where: {
                        id: data.replyMsgId
                    },
                    attributes: ["id", "message"],
                    include: [
                        {
                            model: db.ChatFile,
                            as: "file",
                            attributes: ["url", "weight_mb"]
                        }
                    ]
                });

                result.replyTo = replyMessage;
            }

            await t.commit();

            this.#socket.to(`chat-${data.chatId}`).emit("messageLive", result);
            this.#socket.to([data.userId, data.otherUserId]).emit("updateUserRooms", { roomId: data.chatId });

            res.status(201).send(result);
        } catch (error) {
            await t.rollback();
            res.status(500).send(error.message);
        }
    }

    /**
     * Update read status of the unread messages
     * 
     * @param {import("express").Request} req - Express resquest
     * @param {import("express").Response} res - Express response
     */
    updateMessageStatus = async (req, res) => {
        try {
            const data = req.body;

            const messages = await db.ChatMessage.findAll({
                where: {
                    chat_id: data.chatId,
                    author_id: data.userId,
                    is_read: false
                }
            });

            if (messages.length > 0) {
                for (let i = 0; i < messages.length; i++) {
                    await db.ChatMessage.update(
                        {
                            is_read: true
                        },
                        {
                            where: {
                                id: messages[i].id
                            }
                        }
                    );
                }

                this.#socket.to(`chat-${data.chatId}`).emit("messagesRead", {
                    chat_id: data.chatId,
                    author_id: data.userId
                });
            }

            res.sendStatus(200);
        } catch (error) {
            res.status(500).send(error.message);
        }
    }

    /**
     * Get the latest chat messege sent
     * 
     * @param {import("express").Request} req - Express resquest
     * @param {import("express").Response} res - Express response
     */
    getLatestChatMessageSent = async (req, res) => {
        try {
            const { userId } = req.query;
            if (!userId) return res.status(400).send({ message: "userId is required" });

            const latestMsg = await db.ChatMessage.findOne({
                attributes: ["id", "message", "created_at", "chat_id"],
                include: [
                    {
                        model: db.Chat,
                        as: "chat",
                        attributes: ["id", "user1", "user2"],
                        where: {
                            [Op.or]: [{ user1: userId }, { user2: userId }]
                        },
                        required: true
                    },
                    {
                        model: db.ChatFile,
                        as: "file",
                        attributes: ["id"]
                    }
                ],
                order: [["created_at", "DESC"]]
            });

            if (!latestMsg) {
                return res.status(404).send({ message: "No messages found for user" });
            }

            const latestMsgJson = latestMsg.toJSON();
            const chat = latestMsgJson.chat;

            const otherUserId = userId == chat.user1 ? chat.user2 : chat.user1;

            let withUser = null;
            try {
                const userRes = await axios.get(`${process.env.MAIN_API_URL}/users/get-users-chat`, {
                    params: {
                        security: chatSecurityKey,
                        id: otherUserId
                    }
                });
                withUser = userRes.data.user;
            } catch (err) {
                withUser = null;
            }

            const payload = {
                chatId: chat.id,
                role: withUser ? withUser.role : null
            };

            res.status(200).send(payload);
        } catch (error) {
            res.status(500).send({ message: error.message });
        }
    }
}

module.exports = Chat;