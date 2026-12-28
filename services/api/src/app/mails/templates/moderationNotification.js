import { EMAIL_ASSETS } from '../../config/assets.js';
import { loadTemplateCSS } from '../utils/cssLoader.js';
import { supportEmail } from '../../utils/supportEmail.js';

export const moderationNotificationSubject = 'Moderación de Contenido - hive';

export const moderationNotificationTemplate = (firstName, message) => {
    return `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Moderación de Contenido — hive</title>
    <style>
        ${loadTemplateCSS('baseTemplate.css')}
    </style>
</head>
<body>
    <div class="wrap">
        <div class="frame">
                <div class="logo">
                    <img src="${EMAIL_ASSETS.LOGO}" alt="hive" />
                </div>
                <div class="card">
                <div class="title">🛡️ MODERACIÓN DE CONTENIDO</div>
                <hr class="divider" />
                
                <div class="intro">
                    Hola <strong>${firstName}</strong>,<br><br>
                    Nuestro equipo de moderación ha revisado tu contenido para mantener un ambiente seguro y respetuoso para todos los usuarios de hive.
                </div>
                
                <div class="warning-box">
                    <h3>📋 Acción de Moderación</h3>
                    <p>${message}</p>
                </div>
                
                <div class="info-box">
                    <h3>ℹ️ ¿Por qué recibo este email?</h3>
                    <p>Este mensaje es para informarte sobre acciones tomadas en tu contenido según nuestras políticas de uso.</p>
                </div>
                
                <div class="actions">
                    <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}" class="btn btn-accept">Ir a hive</a>
                    <a href="mailto:${supportEmail()}" class="btn btn-secondary">Contactar soporte</a>
                </div>
                
                <div class="note">
                    Si tienes alguna pregunta sobre esta moderación, no dudes en contactarnos.<br />
                    Saludos,<br />
                    Equipo de moderación de hive
                </div>
            </div>
            </div>
            <!-- FOOTER -->
                <div class="hive-footer">
                <p style="text-align:center;color:#6E747A;font-size:12px;margin:0">hive © ${new Date().getFullYear()}</p>
                </div>
    </div>
</body>
</html>
`;
};