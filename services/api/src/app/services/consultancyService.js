import dbManager from '../../database/manager.js';
import axios from 'axios';
import { chatServiceUrl, chatServiceKey } from '../utils/chatServiceConfig.js';
import { formatConsultancyMessage } from '../utils/consultancyMessageFormatters.js';


const { Consultoria, User } = dbManager.models;

class ConsultancyService {
    /**
     * Crear nueva consultoría
     */
    async createConsultancy(consultancyData, userId) {
        const consultancy = await Consultoria.create({
            firstName: consultancyData.firstName,
            lastName: consultancyData.lastName,
            email: consultancyData.email,
            phone: consultancyData.phone || null,
            industry: consultancyData.industry || null,
            company: consultancyData.company || null,
            consultationType: consultancyData.consultationType,
            message: consultancyData.message || " ",
            contactByPhone: consultancyData.contactByPhone || false,
            userId: userId
        });

        // Crear chat de consultoría en microservicio
        let chatId = null;
        const API_KEY = chatServiceKey();
        const NOTIFICATION_MICROSERVICE_URL = chatServiceUrl();

        try {
            const chatResponse = await axios.post(`${NOTIFICATION_MICROSERVICE_URL}/consultancy/chat`, {
                userId: userId
            }, {
                headers: {
                    'Authorization': `Bearer ${API_KEY}`
                }
            });

            chatId = chatResponse.data?.chat?.id || null;

            // Enviar mensaje inicial con datos de la consultoría
            const consultancyMessage = formatConsultancyMessage(consultancyData);

            await axios.post(`${NOTIFICATION_MICROSERVICE_URL}/consultancy/message`, {
                userId: userId,
                message: consultancyMessage
            }, {
                headers: {
                    'Authorization': `Bearer ${API_KEY}`
                }
            }); 
        } catch (error) {
            console.log("Env Notificacion", NOTIFICATION_MICROSERVICE_URL);
            console.log("Env API Key", API_KEY);
            console.error('Error creating consultancy chat or sending message:', error.message);
        }

        return {
            id: consultancy.id,
            userId: consultancy.userId,
            firstName: consultancy.firstName,
            lastName: consultancy.lastName,
            email: consultancy.email,
            phone: consultancy.phone,
            industry: consultancy.industry,
            company: consultancy.company,
            consultationType: consultancy.consultationType,
            message: consultancy.message,
            contactByPhone: consultancy.contactByPhone,
            created_at: consultancy.created_at,
            chatId: chatId
        };
    }

    /**
     * Obtener todas las consultorías con paginación
     */
    async getConsultancies(page = 1, limit = 10) {
        const offset = (page - 1) * limit;

        const { count, rows } = await Consultoria.findAndCountAll({
            include: [{
                model: User,
                as: 'user',
                attributes: ['id', 'firstName', 'lastName', 'email']
            }],
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['created_at', 'DESC']]
        });

        return {
            data: rows.map(consultancy => ({
                id: consultancy.id,
                userId: consultancy.userId,
                user: consultancy.user,
                firstName: consultancy.firstName,
                lastName: consultancy.lastName,
                email: consultancy.email,
                phone: consultancy.phone,
                industry: consultancy.industry,
                company: consultancy.company,
                consultationType: consultancy.consultationType,
                message: consultancy.message,
                contactByPhone: consultancy.contactByPhone,
                created_at: consultancy.created_at
            })),
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: count,
                pages: Math.ceil(count / limit)
            }
        };
    }

    /**
     * Obtener consultoría por ID
     */
    async getConsultancyById(id) {
        const consultancy = await Consultoria.findByPk(id, {
            include: [{
                model: User,
                as: 'user',
                attributes: ['id', 'firstName', 'lastName', 'email']
            }]
        });

        if (!consultancy) {
            throw new Error('Consultancy not found');
        }

        return {
            id: consultancy.id,
            userId: consultancy.userId,
            user: consultancy.user,
            firstName: consultancy.firstName,
            lastName: consultancy.lastName,
            email: consultancy.email,
            phone: consultancy.phone,
            industry: consultancy.industry,
            company: consultancy.company,
            consultationType: consultancy.consultationType,
            message: consultancy.message,
            contactByPhone: consultancy.contactByPhone,
            created_at: consultancy.created_at,
            updated_at: consultancy.updated_at
        };
    }
}

export default new ConsultancyService();