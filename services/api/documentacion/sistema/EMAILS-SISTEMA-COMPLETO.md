# 📧 APIA - Sistema Completo de Emails

## 📋 **Índice**
- [Arquitectura del Sistema](#-arquitectura-del-sistema)
- [Tipos de Emails](#-tipos-de-emails)
- [Configuración SendGrid](#-configuración-sendgrid)
- [Templates HTML](#-templates-html)
- [Servicios de Email](#-servicios-de-email)
- [Integración con Endpoints](#-integración-con-endpoints)
- [Monitoreo y Métricas](#-monitoreo-y-métricas)
- [Testing](#-testing)
- [Troubleshooting](#-troubleshooting)

---

## 🏗️ **Arquitectura del Sistema**

### **Concepto General**
El sistema de emails de APIA proporciona notificaciones automáticas y comunicación en tiempo real para:
- **Autenticación**: Verificación de email y recuperación de contraseña
- **Bienvenida**: Onboarding de nuevos usuarios
- **Social**: Notificaciones de contactos, comentarios y reacciones
- **Comunidades**: Invitaciones y solicitudes de membresía
- **Sistema**: Alertas y notificaciones administrativas

### **Principios de Diseño**
- ✅ **Asíncrono**: Envío sin bloquear operaciones principales
- ✅ **Resiliente**: Manejo de errores y reintentos automáticos
- ✅ **Escalable**: Soporte para alto volumen de emails
- ✅ **Personalizado**: Templates dinámicos con datos del usuario
- ✅ **Monitoreado**: Métricas de entrega y engagement

### **Stack Tecnológico**
- **SendGrid**: Servicio de envío de emails transaccionales
- **HTML Templates**: Templates responsivos con CSS inline
- **Dynamic Data**: Personalización con datos de usuario y contexto
- **Error Handling**: Logging y manejo de fallos de entrega

---

## 📨 **Tipos de Emails**

### **1. Emails de Autenticación**

#### **Email de Bienvenida**
- **Trigger**: Registro exitoso de usuario
- **Propósito**: Dar la bienvenida y guiar primeros pasos
- **Template**: `welcome-email.html`
- **Datos**: Nombre, rol, link de verificación

#### **Verificación de Email**
- **Trigger**: Registro de usuario o cambio de email
- **Propósito**: Confirmar propiedad del email
- **Template**: `email-verification.html`
- **Datos**: Nombre, token de verificación, link de confirmación

#### **Recuperación de Contraseña**
- **Trigger**: Solicitud de reset de contraseña
- **Propósito**: Permitir cambio seguro de contraseña
- **Template**: `password-reset.html`
- **Datos**: Nombre, token de reset, link de cambio

### **2. Emails Sociales**

#### **Nueva Solicitud de Contacto**
- **Trigger**: Usuario envía solicitud de contacto
- **Propósito**: Notificar al destinatario sobre nueva solicitud
- **Template**: `contact-request.html`
- **Datos**: Nombre del solicitante, mensaje, perfil, botones de acción

#### **Solicitud de Contacto Aceptada**
- **Trigger**: Solicitud de contacto es aceptada
- **Propósito**: Confirmar nueva conexión establecida
- **Template**: `contact-accepted.html`
- **Datos**: Nombre del contacto, perfil, sugerencias de interacción

#### **Nuevo Comentario en Post**
- **Trigger**: Alguien comenta en post del usuario
- **Propósito**: Mantener engagement y conversación
- **Template**: `new-comment.html`
- **Datos**: Autor del comentario, contenido del post, comentario

### **3. Emails de Comunidades**

#### **Invitación a Comunidad**
- **Trigger**: Admin/Creador invita usuario a comunidad
- **Propósito**: Invitar a unirse a comunidad específica
- **Template**: `community-invitation.html`
- **Datos**: Nombre de comunidad, invitador, descripción, token de aceptación

#### **Solicitud de Unión a Comunidad**
- **Trigger**: Usuario solicita unirse a comunidad
- **Propósito**: Notificar a admins sobre nueva solicitud
- **Template**: `community-request.html`
- **Datos**: Solicitante, comunidad, mensaje, botones de aprobación

---

## ⚙️ **Configuración SendGrid**

### **Variables de Entorno**
```bash
# .env
SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
SENDGRID_FROM_EMAIL=noreply@apia.com.ar
SENDGRID_FROM_NAME=APIA Platform
FRONTEND_URL=https://app.apia.com.ar
```

### **Configuración del Cliente**
```javascript
// config/email.js
import sgMail from '@sendgrid/mail';

// Configurar SendGrid
sgMail.setApiKey(process.env.SENDGRID_API_KEY);

export const EMAIL_CONFIG = {
    FROM_EMAIL: process.env.SENDGRID_FROM_EMAIL || 'noreply@apia.com.ar',
    FROM_NAME: process.env.SENDGRID_FROM_NAME || 'APIA Platform',
    FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:3000',
    
    // Templates IDs (si usas Dynamic Templates de SendGrid)
    TEMPLATES: {
        WELCOME: 'd-1234567890abcdef',
        EMAIL_VERIFICATION: 'd-abcdef1234567890',
        PASSWORD_RESET: 'd-567890abcdef1234',
        CONTACT_REQUEST: 'd-cdef1234567890ab',
        CONTACT_ACCEPTED: 'd-ef1234567890abcd',
        NEW_COMMENT: 'd-234567890abcdef1',
        COMMUNITY_INVITATION: 'd-4567890abcdef123',
        COMMUNITY_REQUEST: 'd-7890abcdef123456'
    }
};
```

### **Configuración de Dominio**
```javascript
// Configuración de autenticación de dominio en SendGrid
// 1. Verificar dominio apia.com.ar
// 2. Configurar DKIM y SPF records
// 3. Configurar link branding para tracking
// 4. Configurar IP dedicada (opcional para alto volumen)

export const DOMAIN_CONFIG = {
    domain: 'apia.com.ar',
    subdomain: 'mail', // mail.apia.com.ar
    dkim: {
        selector: 'sg1',
        publicKey: 'MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQC...'
    },
    spf: 'v=spf1 include:sendgrid.net ~all',
    tracking: {
        click: true,
        open: true,
        subscription: false
    }
};
```

---

## 🎨 **Templates HTML**

### **Template Base**
```html
<!-- templates/base-template.html -->
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{subject}} - APIA</title>
    <style>
        /* CSS Inline para compatibilidad con clientes de email */
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333333;
            background-color: #f4f4f4;
            margin: 0;
            padding: 0;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            background-color: #ffffff;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        }
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px 20px;
            text-align: center;
        }
        .logo {
            font-size: 28px;
            font-weight: bold;
            margin-bottom: 10px;
        }
        .content {
            padding: 40px 30px;
        }
        .button {
            display: inline-block;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 12px 30px;
            text-decoration: none;
            border-radius: 6px;
            font-weight: bold;
            margin: 20px 0;
        }
        .button:hover {
            opacity: 0.9;
        }
        .footer {
            background-color: #f8f9fa;
            padding: 20px;
            text-align: center;
            font-size: 14px;
            color: #666666;
        }
        .social-links {
            margin: 20px 0;
        }
        .social-links a {
            display: inline-block;
            margin: 0 10px;
            color: #667eea;
            text-decoration: none;
        }
        @media only screen and (max-width: 600px) {
            .container {
                width: 100% !important;
                margin: 0 !important;
            }
            .content {
                padding: 20px !important;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">APIA</div>
            <div>Plataforma de Conexión Industrial</div>
        </div>
        
        <div class="content">
            {{content}}
        </div>
        
        <div class="footer">
            <div class="social-links">
                <a href="https://linkedin.com/company/apia">LinkedIn</a>
                <a href="https://twitter.com/apia">Twitter</a>
                <a href="https://apia.com.ar">Sitio Web</a>
            </div>
            <p>
                © 2025 APIA Platform. Todos los derechos reservados.<br>
                Buenos Aires, Argentina
            </p>
            <p style="font-size: 12px;">
                Si no deseas recibir estos emails, puedes 
                <a href="{{unsubscribe_url}}">darte de baja aquí</a>
            </p>
        </div>
    </div>
</body>
</html>
```

### **Template de Bienvenida**
```html
<!-- templates/welcome-email.html -->
<h1>¡Bienvenido a APIA, {{firstName}}!</h1>

<p>Nos alegra mucho tenerte como parte de nuestra comunidad industrial. APIA es la plataforma que conecta profesionales, empresas y parques industriales de toda Argentina.</p>

<div style="background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin: 20px 0;">
    <h3>🎯 ¿Qué puedes hacer en APIA?</h3>
    <ul>
        <li><strong>Conectar</strong> con profesionales de tu sector</li>
        <li><strong>Compartir</strong> experiencias y conocimientos</li>
        <li><strong>Unirte</strong> a comunidades especializadas</li>
        <li><strong>Descubrir</strong> oportunidades de negocio</li>
    </ul>
</div>

<p>Para comenzar, necesitamos verificar tu dirección de email:</p>

<div style="text-align: center; margin: 30px 0;">
    <a href="{{verificationUrl}}" class="button">
        ✅ Verificar mi Email
    </a>
</div>

<p>Una vez verificado tu email, podrás acceder a todas las funcionalidades de la plataforma.</p>

<div style="border-left: 4px solid #667eea; padding-left: 20px; margin: 20px 0;">
    <p><strong>💡 Consejo:</strong> Completa tu perfil con información sobre tu experiencia y sector industrial para conectar con personas afines.</p>
</div>

<p>Si tienes alguna pregunta, no dudes en contactarnos respondiendo a este email.</p>

<p>¡Bienvenido a la comunidad APIA!</p>

<p>
    Saludos,<br>
    <strong>El equipo de APIA</strong>
</p>
```

### **Template de Solicitud de Contacto**
```html
<!-- templates/contact-request.html -->
<h1>Nueva solicitud de contacto</h1>

<p>Hola {{receiverName}},</p>

<p><strong>{{senderName}}</strong> quiere conectar contigo en APIA.</p>

<div style="background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin: 20px 0;">
    <div style="display: flex; align-items: center; margin-bottom: 15px;">
        <img src="{{senderAvatar}}" alt="{{senderName}}" style="width: 60px; height: 60px; border-radius: 50%; margin-right: 15px;">
        <div>
            <h3 style="margin: 0;">{{senderName}}</h3>
            <p style="margin: 5px 0; color: #666;">{{senderRole}} • {{senderIndustry}}</p>
            <p style="margin: 0; color: #666;">{{senderLocation}}</p>
        </div>
    </div>
    
    {{#if message}}
    <div style="background-color: white; padding: 15px; border-radius: 4px; border-left: 4px solid #667eea;">
        <p style="margin: 0; font-style: italic;">"{{message}}"</p>
    </div>
    {{/if}}
</div>

<p>Puedes revisar su perfil completo y decidir si aceptar la solicitud:</p>

<div style="text-align: center; margin: 30px 0;">
    <a href="{{acceptUrl}}" class="button" style="background-color: #28a745; margin-right: 10px;">
        ✅ Aceptar Solicitud
    </a>
    <a href="{{rejectUrl}}" class="button" style="background-color: #dc3545;">
        ❌ Rechazar
    </a>
</div>

<p>También puedes gestionar todas tus solicitudes desde tu <a href="{{dashboardUrl}}">panel de control</a>.</p>

<p>
    Saludos,<br>
    <strong>El equipo de APIA</strong>
</p>
```

### **Template de Invitación a Comunidad**
```html
<!-- templates/community-invitation.html -->
<h1>Invitación a comunidad</h1>

<p>Hola {{inviteeName}},</p>

<p><strong>{{inviterName}}</strong> te ha invitado a unirte a la comunidad <strong>{{communityName}}</strong> en APIA.</p>

<div style="background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin: 20px 0;">
    <div style="text-align: center; margin-bottom: 15px;">
        <img src="{{communityAvatar}}" alt="{{communityName}}" style="width: 80px; height: 80px; border-radius: 50%;">
    </div>
    
    <h3 style="text-align: center; margin: 10px 0;">{{communityName}}</h3>
    <p style="text-align: center; color: #666; margin: 5px 0;">Sector: {{communitySector}}</p>
    
    {{#if communityBio}}
    <p style="text-align: center; font-style: italic;">{{communityBio}}</p>
    {{/if}}
    
    <div style="text-align: center; margin-top: 15px;">
        <span style="background-color: #667eea; color: white; padding: 5px 15px; border-radius: 20px; font-size: 14px;">
            {{memberCount}} miembros
        </span>
    </div>
</div>

<div style="border-left: 4px solid #667eea; padding-left: 20px; margin: 20px 0;">
    <p><strong>¿Por qué unirte?</strong></p>
    <ul>
        <li>Conecta con profesionales de {{communitySector}}</li>
        <li>Comparte experiencias y conocimientos</li>
        <li>Participa en discusiones especializadas</li>
        <li>Descubre oportunidades de colaboración</li>
    </ul>
</div>

<div style="text-align: center; margin: 30px 0;">
    <a href="{{acceptInvitationUrl}}" class="button">
        🚀 Unirme a la Comunidad
    </a>
</div>

<p style="font-size: 14px; color: #666;">
    Esta invitación expira el {{expirationDate}}. Si no deseas unirte, simplemente ignora este email.
</p>

<p>
    Saludos,<br>
    <strong>El equipo de APIA</strong>
</p>
```

---

## 🔧 **Servicios de Email**

### **Servicio Base de Email**
```javascript
// services/emailService.js
import sgMail from '@sendgrid/mail';
import fs from 'fs';
import path from 'path';
import { EMAIL_CONFIG } from '../config/email.js';

class EmailService {
    constructor() {
        sgMail.setApiKey(process.env.SENDGRID_API_KEY);
        this.templatesPath = path.join(process.cwd(), 'src/templates');
    }

    /**
     * Cargar template HTML
     */
    loadTemplate(templateName) {
        const templatePath = path.join(this.templatesPath, `${templateName}.html`);
        return fs.readFileSync(templatePath, 'utf8');
    }

    /**
     * Reemplazar variables en template
     */
    replaceTemplateVariables(template, variables) {
        let result = template;
        
        // Reemplazar variables simples {{variable}}
        Object.keys(variables).forEach(key => {
            const regex = new RegExp(`{{${key}}}`, 'g');
            result = result.replace(regex, variables[key] || '');
        });

        // Manejar condicionales {{#if variable}}...{{/if}}
        result = result.replace(/{{#if\s+(\w+)}}(.*?){{\/if}}/gs, (match, condition, content) => {
            return variables[condition] ? content : '';
        });

        return result;
    }

    /**
     * Enviar email genérico
     */
    async sendEmail({ to, subject, templateName, templateData = {} }) {
        try {
            // Cargar template base
            const baseTemplate = this.loadTemplate('base-template');
            const contentTemplate = this.loadTemplate(templateName);

            // Reemplazar variables en contenido
            const content = this.replaceTemplateVariables(contentTemplate, templateData);

            // Reemplazar en template base
            const finalHtml = this.replaceTemplateVariables(baseTemplate, {
                ...templateData,
                subject,
                content,
                unsubscribe_url: `${EMAIL_CONFIG.FRONTEND_URL}/unsubscribe?email=${encodeURIComponent(to)}`
            });

            const msg = {
                to,
                from: {
                    email: EMAIL_CONFIG.FROM_EMAIL,
                    name: EMAIL_CONFIG.FROM_NAME
                },
                subject,
                html: finalHtml,
                // Agregar categorías para tracking
                categories: [templateName, 'transactional'],
                // Custom args para tracking
                customArgs: {
                    template: templateName,
                    environment: process.env.NODE_ENV || 'development'
                }
            };

            const result = await sgMail.send(msg);
            
            // Log exitoso
            this.logEmailSent(to, subject, templateName, true);
            
            return result;
        } catch (error) {
            // Log error
            this.logEmailSent(to, subject, templateName, false, error.message);
            throw error;
        }
    }

    /**
     * Log de emails enviados
     */
    logEmailSent(to, subject, template, success, error = null) {
        const logEntry = {
            timestamp: new Date().toISOString(),
            to,
            subject,
            template,
            success,
            error,
            type: 'EMAIL_SENT'
        };
        
        console.log(JSON.stringify(logEntry));
        
        // En producción, enviar a servicio de logs
        if (process.env.NODE_ENV === 'production') {
            // sendToLogService(logEntry);
        }
    }

    /**
     * Envío asíncrono (no bloquea la respuesta)
     */
    async sendEmailAsync(emailData) {
        // Enviar en background sin esperar respuesta
        setImmediate(async () => {
            try {
                await this.sendEmail(emailData);
            } catch (error) {
                console.error('Background email failed:', error);
            }
        });
    }
}

export default new EmailService();
```

### **Servicios Específicos por Tipo**

#### **Servicio de Autenticación**
```javascript
// services/authEmailService.js
import emailService from './emailService.js';
import { EMAIL_CONFIG } from '../config/email.js';

class AuthEmailService {
    /**
     * Email de bienvenida
     */
    async sendWelcomeEmail(user, verificationToken) {
        const verificationUrl = `${EMAIL_CONFIG.FRONTEND_URL}/verify-email?token=${verificationToken}`;
        
        await emailService.sendEmailAsync({
            to: user.email,
            subject: '¡Bienvenido a APIA! Verifica tu email',
            templateName: 'welcome-email',
            templateData: {
                firstName: user.firstName || user.firstName || 'Usuario',
                verificationUrl
            }
        });
    }

    /**
     * Email de verificación
     */
    async sendEmailVerification(user, verificationToken) {
        const verificationUrl = `${EMAIL_CONFIG.FRONTEND_URL}/verify-email?token=${verificationToken}`;
        
        await emailService.sendEmailAsync({
            to: user.email,
            subject: 'Verifica tu dirección de email - APIA',
            templateName: 'email-verification',
            templateData: {
                firstName: user.firstName || user.firstName || 'Usuario',
                verificationUrl
            }
        });
    }

    /**
     * Email de recuperación de contraseña
     */
    async sendPasswordReset(user, resetToken) {
        const resetUrl = `${EMAIL_CONFIG.FRONTEND_URL}/reset-password?token=${resetToken}`;
        
        await emailService.sendEmailAsync({
            to: user.email,
            subject: 'Recuperar contraseña - APIA',
            templateName: 'password-reset',
            templateData: {
                firstName: user.firstName || user.firstName || 'Usuario',
                resetUrl
            }
        });
    }
}

export default new AuthEmailService();
```

#### **Servicio de Contactos**
```javascript
// services/contactEmailService.js
import emailService from './emailService.js';
import { EMAIL_CONFIG } from '../config/email.js';

class ContactEmailService {
    /**
     * Notificar nueva solicitud de contacto
     */
    async sendContactRequest(sender, receiver, message, requestId) {
        const acceptUrl = `${EMAIL_CONFIG.FRONTEND_URL}/contacts/requests/${requestId}/accept`;
        const rejectUrl = `${EMAIL_CONFIG.FRONTEND_URL}/contacts/requests/${requestId}/reject`;
        const dashboardUrl = `${EMAIL_CONFIG.FRONTEND_URL}/contacts/requests`;

        await emailService.sendEmailAsync({
            to: receiver.email,
            subject: `${sender.firstName} quiere conectar contigo en APIA`,
            templateName: 'contact-request',
            templateData: {
                receiverName: receiver.firstName || receiver.firstName,
                senderName: sender.firstName || sender.firstName,
                senderRole: sender.role?.name || 'Usuario',
                senderIndustry: sender.industry || 'No especificado',
                senderLocation: `${sender.city || ''}, ${sender.province || ''}`.trim().replace(/^,\s*/, ''),
                senderAvatar: sender.avatarUrl || `${EMAIL_CONFIG.FRONTEND_URL}/default-avatar.png`,
                message,
                acceptUrl,
                rejectUrl,
                dashboardUrl
            }
        });
    }

    /**
     * Notificar solicitud aceptada
     */
    async sendContactAccepted(acceptedBy, requester) {
        const profileUrl = `${EMAIL_CONFIG.FRONTEND_URL}/profile/${acceptedBy.id}`;
        const contactsUrl = `${EMAIL_CONFIG.FRONTEND_URL}/contacts`;

        await emailService.sendEmailAsync({
            to: requester.email,
            subject: `${acceptedBy.firstName} aceptó tu solicitud de contacto`,
            templateName: 'contact-accepted',
            templateData: {
                requesterName: requester.firstName || requester.firstName,
                contactName: acceptedBy.firstName || acceptedBy.firstName,
                contactRole: acceptedBy.role?.name || 'Usuario',
                contactIndustry: acceptedBy.industry || 'No especificado',
                contactAvatar: acceptedBy.avatarUrl || `${EMAIL_CONFIG.FRONTEND_URL}/default-avatar.png`,
                profileUrl,
                contactsUrl
            }
        });
    }

    /**
     * Notificar nuevo comentario en post
     */
    async sendNewComment(postAuthor, commenter, post, comment) {
        const postUrl = `${EMAIL_CONFIG.FRONTEND_URL}/posts/${post.id}`;

        await emailService.sendEmailAsync({
            to: postAuthor.email,
            subject: `${commenter.firstName} comentó en tu publicación`,
            templateName: 'new-comment',
            templateData: {
                authorName: postAuthor.firstName || postAuthor.firstName,
                commenterName: commenter.firstName || commenter.firstName,
                commenterAvatar: commenter.avatarUrl || `${EMAIL_CONFIG.FRONTEND_URL}/default-avatar.png`,
                postContent: post.content.substring(0, 150) + (post.content.length > 150 ? '...' : ''),
                commentContent: comment.content,
                postUrl
            }
        });
    }
}

export default new ContactEmailService();
```

#### **Servicio de Comunidades**
```javascript
// services/communityEmailService.js
import emailService from './emailService.js';
import { EMAIL_CONFIG } from '../config/email.js';

class CommunityEmailService {
    /**
     * Enviar invitación a comunidad
     */
    async sendCommunityInvitation(inviter, inviteeEmail, community, invitationToken) {
        const acceptInvitationUrl = `${EMAIL_CONFIG.FRONTEND_URL}/communities/invitations/${invitationToken}/accept`;
        const expirationDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString('es-AR');

        await emailService.sendEmailAsync({
            to: inviteeEmail,
            subject: `Invitación a la comunidad ${community.name} - APIA`,
            templateName: 'community-invitation',
            templateData: {
                inviteeName: 'Usuario', // No tenemos el nombre del invitado por email
                inviterName: inviter.firstName || inviter.firstName,
                communityName: community.name,
                communitySector: community.sector || 'General',
                communityBio: community.bio,
                communityAvatar: community.avatarUrl || `${EMAIL_CONFIG.FRONTEND_URL}/default-community.png`,
                memberCount: community.memberCount || 0,
                acceptInvitationUrl,
                expirationDate
            }
        });
    }

    /**
     * Notificar solicitud de unión a comunidad
     */
    async sendCommunityRequest(requester, community, admins, message, requestId) {
        const approveUrl = `${EMAIL_CONFIG.FRONTEND_URL}/communities/${community.id}/requests/${requestId}/approve`;
        const rejectUrl = `${EMAIL_CONFIG.FRONTEND_URL}/communities/${community.id}/requests/${requestId}/reject`;
        const manageUrl = `${EMAIL_CONFIG.FRONTEND_URL}/communities/${community.id}/manage`;

        // Enviar a todos los admins
        for (const admin of admins) {
            await emailService.sendEmailAsync({
                to: admin.email,
                subject: `Nueva solicitud para ${community.name}`,
                templateName: 'community-request',
                templateData: {
                    adminName: admin.firstName || admin.firstName,
                    requesterName: requester.firstName || requester.firstName,
                    requesterRole: requester.role?.name || 'Usuario',
                    requesterIndustry: requester.industry || 'No especificado',
                    requesterAvatar: requester.avatarUrl || `${EMAIL_CONFIG.FRONTEND_URL}/default-avatar.png`,
                    communityName: community.name,
                    message,
                    approveUrl,
                    rejectUrl,
                    manageUrl
                }
            });
        }
    }
}

export default new CommunityEmailService();
```

---

## 🔗 **Integración con Endpoints**

### **Integración en Autenticación**
```javascript
// services/authService.js
import authEmailService from './authEmailService.js';
import tokenService from './tokenService.js';

class AuthService {
    async register(userData) {
        // ... lógica de registro

        // Generar token de verificación
        const verificationToken = await tokenService.createEmailVerificationToken(user.id);

        // Enviar email de bienvenida (asíncrono)
        await authEmailService.sendWelcomeEmail(user, verificationToken);

        return this.formatUserResponse(user, role);
    }

    async forgotPassword(email) {
        const user = await User.findOne({ where: { email: email.toLowerCase() } });
        if (!user) {
            // Por seguridad, no revelar si el email existe
            return { message: 'If the email exists, a reset link has been sent' };
        }

        // Generar token de reset
        const resetToken = await tokenService.createPasswordResetToken(user.id);

        // Enviar email de reset (asíncrono)
        await authEmailService.sendPasswordReset(user, resetToken);

        return { message: 'Password reset email sent' };
    }
}
```

### **Integración en Contactos**
```javascript
// services/contactService.js
import contactEmailService from './contactEmailService.js';

class ContactService {
    async sendContactRequest(senderId, receiverId, message) {
        // ... lógica de creación de solicitud

        // Obtener datos completos para email
        const [sender, receiver] = await Promise.all([
            User.findByPk(senderId, { include: [{ model: Role, as: 'role' }] }),
            User.findByPk(receiverId, { include: [{ model: Role, as: 'role' }] })
        ]);

        // Enviar notificación por email (asíncrono)
        await contactEmailService.sendContactRequest(sender, receiver, message, request.id);

        return formatContactRequestResponse(request, sender);
    }

    async updateContactRequest(requestId, userId, status) {
        // ... lógica de actualización

        if (status === 'accepted') {
            // Obtener datos para email
            const [acceptedBy, requester] = await Promise.all([
                User.findByPk(userId, { include: [{ model: Role, as: 'role' }] }),
                User.findByPk(request.senderId, { include: [{ model: Role, as: 'role' }] })
            ]);

            // Notificar aceptación (asíncrono)
            await contactEmailService.sendContactAccepted(acceptedBy, requester);
        }

        return formatContactRequestResponse(updatedRequest, requester);
    }
}
```

### **Integración en Comentarios**
```javascript
// services/postService.js
import contactEmailService from './contactEmailService.js';

class PostService {
    async createComment(postId, userId, content) {
        // ... lógica de creación de comentario

        // Si el comentario no es del autor del post, notificar
        if (post.userId !== userId) {
            const [postAuthor, commenter] = await Promise.all([
                User.findByPk(post.userId),
                User.findByPk(userId)
            ]);

            // Enviar notificación (asíncrono)
            await contactEmailService.sendNewComment(postAuthor, commenter, post, comment);
        }

        return formatCommentResponse(comment, user);
    }
}
```

---

## 📊 **Monitoreo y Métricas**

### **Métricas de Email**
```javascript
// utils/emailMetrics.js
class EmailMetrics {
    /**
     * Log métricas de email
     */
    static logEmailMetrics(type, recipient, success, duration, error = null) {
        const metrics = {
            timestamp: new Date().toISOString(),
            type: 'EMAIL_METRICS',
            emailType: type,
            recipient: this.hashEmail(recipient), // Hash para privacidad
            success,
            duration: `${duration}ms`,
            error: error ? error.message : null,
            environment: process.env.NODE_ENV
        };

        console.log(JSON.stringify(metrics));

        // En producción, enviar a servicio de métricas
        if (process.env.NODE_ENV === 'production') {
            // sendToMetricsService(metrics);
        }
    }

    /**
     * Hash email para privacidad en logs
     */
    static hashEmail(email) {
        const crypto = require('crypto');
        return crypto.createHash('sha256').update(email).digest('hex').substring(0, 8);
    }

    /**
     * Obtener estadísticas de emails
     */
    static async getEmailStats(period = '24h') {
        // En implementación real, consultar base de datos de métricas
        return {
            period,
            totalSent: 1250,
            successful: 1198,
            failed: 52,
            successRate: '95.8%',
            byType: {
                'welcome-email': 45,
                'contact-request': 234,
                'community-invitation': 67,
                'password-reset': 23,
                'email-verification': 89
            },
            avgDeliveryTime: '2.3s'
        };
    }
}

export default EmailMetrics;
```

### **Dashboard de Métricas**
```javascript
// routes/emailMetricsRoutes.js
import { Router } from 'express';
import EmailMetrics from '../utils/emailMetrics.js';
import { authenticateToken, requireRole } from '../middlewares/auth.js';

const router = Router();

/**
 * GET /email-metrics/stats
 * Obtener estadísticas de emails (solo admins)
 */
router.get('/stats', 
    authenticateToken, 
    requireRole(['super_admin']), 
    async (req, res) => {
        try {
            const { period = '24h' } = req.query;
            const stats = await EmailMetrics.getEmailStats(period);
            
            res.status(200).json(stats);
        } catch (error) {
            res.status(500).json({
                error: 'Internal Server Error',
                message: 'Failed to get email statistics'
            });
        }
    }
);

export default router;
```

### **Webhooks de SendGrid**
```javascript
// routes/webhookRoutes.js
import { Router } from 'express';
import crypto from 'crypto';

const router = Router();

/**
 * POST /webhooks/sendgrid
 * Webhook para eventos de SendGrid
 */
router.post('/sendgrid', (req, res) => {
    try {
        // Verificar firma de SendGrid
        const signature = req.headers['x-twilio-email-event-webhook-signature'];
        const timestamp = req.headers['x-twilio-email-event-webhook-timestamp'];
        
        if (!verifySignature(req.body, signature, timestamp)) {
            return res.status(401).json({ error: 'Invalid signature' });
        }

        // Procesar eventos
        const events = req.body;
        events.forEach(event => {
            processEmailEvent(event);
        });

        res.status(200).json({ message: 'Events processed' });
    } catch (error) {
        console.error('Webhook error:', error);
        res.status(500).json({ error: 'Webhook processing failed' });
    }
});

function verifySignature(payload, signature, timestamp) {
    const publicKey = process.env.SENDGRID_WEBHOOK_PUBLIC_KEY;
    // Implementar verificación de firma según documentación de SendGrid
    return true; // Simplificado para ejemplo
}

function processEmailEvent(event) {
    const eventData = {
        timestamp: new Date().toISOString(),
        type: 'EMAIL_EVENT',
        event: event.event, // delivered, opened, clicked, bounced, etc.
        email: event.email,
        category: event.category,
        messageId: event.sg_message_id
    };

    console.log(JSON.stringify(eventData));

    // Actualizar métricas en base de datos
    // updateEmailMetrics(eventData);
}

export default router;
```

---

## 🧪 **Testing**

### **Tests de Servicios de Email**
```javascript
// tests/unit/services/emailService.test.js
import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import emailService from '../../../src/services/emailService.js';
import sgMail from '@sendgrid/mail';

// Mock SendGrid
jest.mock('@sendgrid/mail');

describe('EmailService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('sendEmail', () => {
        it('should send email successfully', async () => {
            const mockSend = jest.fn().mockResolvedValue([{ statusCode: 202 }]);
            sgMail.send = mockSend;

            const emailData = {
                to: 'test@example.com',
                subject: 'Test Email',
                templateName: 'welcome-email',
                templateData: { firstName: 'Juan' }
            };

            await emailService.sendEmail(emailData);

            expect(mockSend).toHaveBeenCalledWith(
                expect.objectContaining({
                    to: 'test@example.com',
                    subject: 'Test Email',
                    html: expect.stringContaining('Juan')
                })
            );
        });

        it('should handle email sending errors', async () => {
            const mockSend = jest.fn().mockRejectedValue(new Error('SendGrid error'));
            sgMail.send = mockSend;

            const emailData = {
                to: 'test@example.com',
                subject: 'Test Email',
                templateName: 'welcome-email',
                templateData: { firstName: 'Juan' }
            };

            await expect(emailService.sendEmail(emailData)).rejects.toThrow('SendGrid error');
        });
    });

    describe('template processing', () => {
        it('should replace template variables correctly', () => {
            const template = 'Hello {{name}}, welcome to {{platform}}!';
            const variables = { name: 'Juan', platform: 'APIA' };

            const result = emailService.replaceTemplateVariables(template, variables);

            expect(result).toBe('Hello Juan, welcome to APIA!');
        });

        it('should handle conditional blocks', () => {
            const template = '{{#if showMessage}}Message: {{message}}{{/if}}';
            
            const withMessage = emailService.replaceTemplateVariables(template, {
                showMessage: true,
                message: 'Hello'
            });
            
            const withoutMessage = emailService.replaceTemplateVariables(template, {
                showMessage: false,
                message: 'Hello'
            });

            expect(withMessage).toBe('Message: Hello');
            expect(withoutMessage).toBe('');
        });
    });
});
```

### **Tests de Integración**
```javascript
// tests/integration/emails.test.js
import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import app from '../../src/app.js';
import { sequelize } from '../../src/database/connection.js';
import authEmailService from '../../src/services/authEmailService.js';

describe('Email Integration', () => {
    let testUser;

    beforeAll(async () => {
        await sequelize.authenticate();
    });

    afterAll(async () => {
        await sequelize.close();
    });

    describe('Registration Email Flow', () => {
        it('should send welcome email on user registration', async () => {
            const spy = jest.spyOn(authEmailService, 'sendWelcomeEmail');

            const userData = {
                email: 'newuser@test.com',
                password: 'Test123!',
                firstName: 'Test',
                lastName: 'User',
                roleKey: 'persona'
            };

            const response = await request(app)
                .post('/api/v1/auth/register')
                .send(userData)
                .expect(201);

            expect(spy).toHaveBeenCalledWith(
                expect.objectContaining({
                    email: 'newuser@test.com',
                    firstName: 'Test'
                }),
                expect.any(String) // verification token
            );

            spy.mockRestore();
        });
    });

    describe('Contact Request Email Flow', () => {
        it('should send email when contact request is created', async () => {
            // Test implementation
        });
    });
});
```

---

## 🔧 **Troubleshooting**

### **Errores Comunes**

#### **1. Error de Autenticación SendGrid**
```bash
# Error: Unauthorized
# Solución: Verificar API key
echo $SENDGRID_API_KEY
# Debe empezar con SG.
```

#### **2. Templates No Encontrados**
```bash
# Error: ENOENT: no such file or directory
# Solución: Verificar ruta de templates
ls src/templates/
# Debe contener archivos .html
```

#### **3. Variables No Reemplazadas**
```javascript
// Error: {{variable}} aparece en email final
// Solución: Verificar nombres de variables
const templateData = {
    firstName: user.firstName, // ✅ Correcto
    first_name: user.firstName // ❌ Incorrecto si template usa {{firstName}}
};
```

### **Comandos de Diagnóstico**
```bash
# Verificar configuración
node -e "console.log(process.env.SENDGRID_API_KEY ? 'API Key configured' : 'API Key missing')"

# Test de conectividad SendGrid
curl -X POST https://api.sendgrid.com/v3/mail/send \
  -H "Authorization: Bearer $SENDGRID_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"personalizations":[{"to":[{"email":"test@example.com"}]}],"from":{"email":"test@example.com"},"subject":"Test","content":[{"type":"text/plain","value":"Test"}]}'

# Verificar templates
find src/templates -name "*.html" -exec echo "Template: {}" \;
```

### **Logs de Debugging**
```javascript
// Habilitar logs detallados
process.env.DEBUG_EMAILS = 'true';

// En emailService.js
if (process.env.DEBUG_EMAILS === 'true') {
    console.log('Email data:', JSON.stringify(emailData, null, 2));
    console.log('Template variables:', JSON.stringify(templateData, null, 2));
    console.log('Final HTML preview:', finalHtml.substring(0, 200) + '...');
}
```

---

## 🚀 **Roadmap y Mejoras Futuras**

### **Fase 2: Funcionalidades Avanzadas**
- [ ] **Templates dinámicos**: Editor visual de templates
- [ ] **Segmentación**: Emails personalizados por rol/industria
- [ ] **A/B Testing**: Pruebas de diferentes versiones
- [ ] **Automatización**: Secuencias de emails automáticas
- [ ] **Personalización avanzada**: ML para contenido personalizado

### **Fase 3: Escalabilidad**
- [ ] **Queue system**: Redis/Bull para manejo de cola
- [ ] **Batch processing**: Envío masivo optimizado
- [ ] **Multi-tenant**: Soporte para múltiples organizaciones
- [ ] **Analytics avanzados**: Dashboard completo de métricas
- [ ] **Integración CRM**: Sincronización con sistemas externos

### **Optimizaciones Técnicas**
- [ ] **Caché de templates**: Redis para templates compilados
- [ ] **CDN para imágenes**: Optimización de assets
- [ ] **Retry logic**: Reintentos inteligentes con backoff
- [ ] **Rate limiting**: Control de envío por usuario/hora
- [ ] **Compliance**: GDPR, CAN-SPAM, LGPD

---

**Total del Sistema:** 8 tipos de emails, templates responsivos, integración completa con SendGrid, monitoreo avanzado y testing automatizado para comunicación efectiva en el ecosistema APIA.