const { Op } = require("sequelize");
const db = require("@/database/models");
const axios = require('axios');

const MAIN_API_URL = process.env.MAIN_API_URL || 'http://localhost:3001/api/v1';
const chatSecurityKey = process.env.CHAT_SECURITY_KEY || 'chat-access-2024';

// Validar configuración al inicializar
if (!process.env.MAIN_API_URL) {
    console.warn('MAIN_API_URL not set, using default:', MAIN_API_URL);
}
if (!process.env.CHAT_SECURITY_KEY ) {
    console.warn('CHAT_SECURITY_KEY  not set, using default');
}

/**
 * Consultancy controller
 */
class Consultancy {
    /**
     * Create consultancy chat
     * 
     * @param {import("express").Request} req - Express request
     * @param {import("express").Response} res - Express response
     */
    createConsultancyChat = async (req, res) => {
        try {
            const { userId } = req.body;

            if (!userId) {
                return res.status(400).send({ message: "userId is required" });
            }

            // Check if consultancy chat already exists
            const existingChat = await db.Chat.findOne({
                where: {
                    [Op.or]: [
                        { user1: userId, is_admin_consultant: true },
                        { user2: userId, is_admin_consultant: true }
                    ]
                }
            });

            if (existingChat) {
                return res.status(200).send({
                    message: "Consultancy chat already exists",
                    chat: existingChat
                });
            }

            // Obtener admin usando Round Robin
            const assignedAdmin = await this.getNextAdminRoundRobin();
            // Create consultancy chat with assigned admin
            const consultancyChat = await db.Chat.create({
                user1: userId,
                user2: assignedAdmin.id, // Admin real asignado
                is_with_admin: true,
                is_admin_consultant: true
            });

            res.status(201).send({
                message: "Consultancy chat created successfully",
                chat: consultancyChat,
                assignedAdmin: {
                    id: assignedAdmin.id,
                    name: assignedAdmin.name
                }
            });
        } catch (error) {
            console.error('Error in createConsultancyChat:', error);
            
            // Si no hay admins disponibles, retornar error específico
            if (error.message.includes('Failed to fetch admins') || error.message.includes('No admins available')) {
                return res.status(503).send({ 
                    message: "Consultancy service temporarily unavailable - no admins online",
                    error: "NO_ADMINS_AVAILABLE"
                });
            }
            
            res.status(500).send({ message: error.message });
        }
    }

    /**
     * Obtener todos los admins del backend principal
     */
    async getAdmins() {
        try {
            const response = await axios.get(
                `${MAIN_API_URL}/users/get-admins-chat`,
                {
                    params: {
                        security: chatSecurityKey
                    }
                }
            );
            
            if (!response.data || !response.data.data) {
                throw new Error('Invalid response format from backend');
            }
            
            return response.data.data; // Array de admins
        } catch (error) {
            console.error('Error fetching admins:', error.response?.data || error.message);
            
            if (error.response?.status === 400) {
                throw new Error('Invalid request to backend - check chatSecurityKey');
            }
            
            throw new Error('Failed to fetch admins from backend');
        }
    }

    /**
     * Send initial consultancy message to chat
     * 
     * @param {import("express").Request} req - Express request
     * @param {import("express").Response} res - Express response
     */
    sendConsultancyMessage = async (req, res) => {
        try {
            const { userId, message } = req.body;

            if (!userId || !message) {
                return res.status(400).send({ message: "userId and message are required" });
            }

            // Buscar chat de consultoría del usuario
            const consultancyChat = await db.Chat.findOne({
                where: {
                    [Op.or]: [
                        { user1: userId, is_admin_consultant: true },
                        { user2: userId, is_admin_consultant: true }
                    ]
                }
            });

            if (!consultancyChat) {
                return res.status(404).send({ message: "Consultancy chat not found" });
            }

            // Crear mensaje inicial del sistema
            const chatMessage = await db.ChatMessage.create({
                chat_id: consultancyChat.id,
                author_id: userId,
                message: message
            });

            res.status(201).send({
                message: "Consultancy message sent successfully",
                chatMessage: chatMessage
            });
        } catch (error) {
            console.error('Error in sendConsultancyMessage:', error);
            res.status(500).send({ message: error.message });
        }
    }

    /**
     * Asignación Round Robin - Obtener siguiente admin disponible
     */
    async getNextAdminRoundRobin() {
        const admins = await this.getAdmins();
        
        if (!admins || admins.length === 0) {
            throw new Error('No admins available');
        }

        // Validar que todos los admins tengan IDs válidos
        const validAdmins = admins.filter(admin => 
            admin.id && 
            admin.id !== '00000000-0000-0000-0000-000000000000' &&
            admin.id.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i)
        );

        if (validAdmins.length === 0) {
            throw new Error('No valid admins available');
        }

        // Si solo hay un admin válido, retornarlo
        if (validAdmins.length === 1) {
            return validAdmins[0];
        }

        // Obtener último admin asignado (solo UUIDs válidos)
        const validAdminIds = validAdmins.map(admin => admin.id);
        const lastChat = await db.Chat.findOne({
            where: { 
                is_admin_consultant: true,
                user2: { [Op.in]: validAdminIds }
            },
            order: [['created_at', 'DESC']]
        });

        // Si no hay chats previos, usar el primer admin válido
        if (!lastChat) {
            return validAdmins[0];
        }

        // Encontrar índice del último admin asignado
        const currentIndex = validAdmins.findIndex(admin => admin.id === lastChat.user2);
        
        // Si no se encuentra el admin, usar el primero
        if (currentIndex === -1) {
            return validAdmins[0];
        }

        // Siguiente admin en la rotación
        const nextIndex = (currentIndex + 1) % validAdmins.length;
        return validAdmins[nextIndex];
    }
}

module.exports = new Consultancy();