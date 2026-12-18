import { EMAIL_ASSETS } from '../../config/assets.js';
import { loadTemplateCSS } from '../utils/cssLoader.js';

export const moderationNotificationSubject = 'Moderación de Contenido - APIA';

export const moderationNotificationTemplate = (firstName, message) => {
    return `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Moderación de Contenido — APIA</title>
    <style>
        ${loadTemplateCSS('baseTemplate.css')}
    </style>
</head>
<body>
    <div class="wrap">
        <div class="frame">
                <div class="logo">
                    <img src="${EMAIL_ASSETS.LOGO}" alt="Logo APIA" />
                </div>
                <div class="card">
                <div class="title">🛡️ MODERACIÓN DE CONTENIDO</div>
                <hr class="divider" />
                
                <div class="intro">
                    Hola <strong>${firstName}</strong>,<br><br>
                    Nuestro equipo de moderación ha revisado tu contenido para mantener un ambiente seguro y respetuoso para todos los usuarios de APIA.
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
                    <a href="${process.env.FRONTEND_URL || 'https://apia.com'}" class="btn btn-accept">Ir a APIA</a>
                    <a href="mailto:info@grupodelsud.com" class="btn btn-secondary">Contactar Soporte</a>
                </div>
                
                <div class="note">
                    Si tienes alguna pregunta sobre esta moderación, no dudes en contactarnos.<br />
                    Saludos,<br />
                    Equipo de Moderación APIA
                </div>
            </div>
            </div>
            <!-- FOOTER -->
                <div class="apia-footer">
                <img
                    src="${EMAIL_ASSETS.FOOTER}" alt="APIA - Asociación de Parques Industriales Argentinos"
                    style="width: 80%; height: auto; display: block; margin: 0 auto"
                />
                </div>
    </div>
</body>
</html>
`;
};