import { Sequelize } from 'sequelize';
import config from '../../database/config.js';
import UserTokenModel from '../../database/models/userToken.js';
import * as emailTemplates from '../mails/templates/index.js';
import emailService from '../services/emailService.js';

const env = process.env.NODE_ENV || 'development';
const dbConfig = config[env];
const sequelize = new Sequelize(dbConfig.database, dbConfig.username, dbConfig.password, dbConfig);
const UserToken = UserTokenModel(sequelize);

class DebugController {
    /**
     * GET /debug/tokens - Get latest verification tokens for debugging
     */
    async getLatestTokens(req, res) {
        try {
            const tokens = await UserToken.findAll({
                where: { type: 'email_verification' },
                order: [['created_at', 'DESC']],
                limit: 5
            });

            res.json({
                message: 'Latest verification tokens (for debugging)',
                tokens: tokens.map(token => ({
                    id: token.id,
                    userId: token.userId,
                    type: token.type,
                    expiresAt: token.expiresAt,
                    usedAt: token.usedAt,
                    createdAt: token.createdAt
                }))
            });
        } catch (error) {
            console.error('Debug tokens error:', error);
            res.status(500).json({ error: 'Internal Server Error' });
        }
    }

    /**
     * POST /debug/email/:email - Send all email templates to specified email
     */
    async getEmailPreview(req, res) {
        const email = req.params.email || req.body.email;
        
        if (!email || !email.includes('@')) {
            return res.status(400).json({ error: 'Valid email address required' });
        }
        
        try {
            // Enviar todos los templates
            await emailService.sendContactRequest(email, 'Juan Pérez', 'persona', 'Hola, me gustaría conectar contigo', 'https://apia-plataform.s3.sa-east-1.amazonaws.com/apia/avatars/23011cd4-f36d-4b29-bbc3-e929dba3c677-avatar-1759336219696.png', 'https://apia-plataform.s3.sa-east-1.amazonaws.com/apia/banners/550e8400-e29b-41d4-a716-446655440002-banner-1759418713508.png');
            
            await emailService.sendContactAccepted(email, 'María García', 'empresa', 'https://apia-plataform.s3.sa-east-1.amazonaws.com/apia/avatars/23011cd4-f36d-4b29-bbc3-e929dba3c677-avatar-1759336219696.png', 'https://apia-plataform.s3.sa-east-1.amazonaws.com/apia/banners/550e8400-e29b-41d4-a716-446655440002-banner-1759418713508.png');
            
            await emailService.sendCommunityJoinRequest(email, 'Carlos López', 'empresa', 'Desarrolladores APIA', 'Me interesa participar', 'https://apia-plataform.s3.sa-east-1.amazonaws.com/apia/avatars/23011cd4-f36d-4b29-bbc3-e929dba3c677-avatar-1759336219696.png', 'https://apia-plataform.s3.sa-east-1.amazonaws.com/apia/banners/550e8400-e29b-41d4-a716-446655440002-banner-1759418713508.png');
            
            await emailService.sendCommunityInvitation(email, 'demo-invitation-token', 'Innovadores Tech', 'Ana Martín');
            
            await emailService.sendCommunityRequestAccepted(email, 'Desarrolladores APIA', 'Admin', 42);
            
            await emailService.sendPasswordReset(email, 'demo-reset-token');
            
            await emailService.sendWelcomeAndVerification(email, 'Usuario Demo', 'persona', 'demo-token', 'demo-permanent-token');
            
            await emailService.sendModerationNotification({
                email,
                firstName: 'Super Admin',
                message: 'Se ha reportado contenido inapropiado que requiere revisión'
            });
            
            await emailService.sendWarningNotification(email, {
                userName: 'Usuario Demo',
                warningType: 'Contenido Inapropiado',
                warningContent: 'Tu publicación ha sido reportada por violar las normas de la comunidad',
                imageUrl: 'https://apia-plataform.s3.sa-east-1.amazonaws.com/apia/avatars/23011cd4-f36d-4b29-bbc3-e929dba3c677-avatar-1759336219696.png',
                adminName: 'Moderador APIA'
            });
            
            await emailService.sendAccountBlocked(email, 'Usuario Demo', 'Tu cuenta ha sido suspendida por incumplimiento de las políticas de la plataforma', 'Admin APIA');
            
            await emailService.sendAccountDeleted(email, 'Usuario Demo', 'Tu cuenta ha sido eliminada por violaciones repetidas de las normas de la comunidad', 'Admin APIA');

            res.json({ 
                message: 'All email templates sent successfully',
                email,
                templates: 11
            });
        } catch (error) {
            console.error('Email sending error:', error);
            res.status(500).json({ error: 'Failed to send emails' });
        }
    }
}

export default new DebugController();