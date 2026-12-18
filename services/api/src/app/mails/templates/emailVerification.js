import { EMAIL_ASSETS } from '../../config/assets.js';
import { loadAuthCSS } from '../utils/cssLoader.js';

/**
 * Email verification template - Versión exacta de la imagen
 */
export const emailVerificationTemplate = (verificationUrl) => {
    if (!verificationUrl || typeof verificationUrl !== 'string') {
        throw new Error('Invalid verification URL provided');
    }

    const sanitizedUrl = verificationUrl.replace(/["'<>]/g, '');

    return `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        ${loadAuthCSS()}
    </style>
</head>
<body>
    <div class="container">
        <div class="content">
            <div class="logo-container">
                <img src="${EMAIL_ASSETS.LOGO}" alt="Logo APIA" style="height: 44px; width: auto;" />
            </div>

            <div class="card">
                <div class="card-title">VERIFICACIÓN DE MAIL</div>

                <div class="greeting">¡Hola!</div>

                <div class="message">
                    Para completar tu registro en APIA, por favor verifica tu dirección de email haciendo clic en el siguiente enlace.
                </div>

                <a href="${sanitizedUrl}" class="btn">VERIFICAR EMAIL</a>

                <div class="expiry-notice">
                    Este enlace expirará en 24 horas.<br>
                    Si no creaste una cuenta en APIA, puedes ignorar este email.<br><br>
                    Saludos,<br>
                    Equipo de APIA
                </div>
            </div>
        </div>

        <div class="footer">
            <img src="${EMAIL_ASSETS.FOOTER}" alt="APIA - Asociación de Parques Industriales Argentinos" style="width: 80%; height: auto; display: block; margin: 0 auto;" />
        </div>
    </div>
</body>
</html>
`;
};

export const emailVerificationSubject = 'Verifica tu cuenta en APIA';