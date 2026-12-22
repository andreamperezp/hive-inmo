import { EMAIL_ASSETS } from "../../config/assets.js";
import { loadTemplateCSS } from "../utils/cssLoader.js";
import {
    emailFooter,
    emailLogo,
    socialIcons,
    contactInfo,
} from "../components/index.js";

export const bulkInvitationSubject = (communityName) =>
    `¡Has sido invitado a unirte a ${communityName} en hive!`;

export const bulkInvitationTemplate = (
    userName,
    communityName,
    inviterName,
    verificationUrl,
    userEmail,
    temporaryPassword
) => {
    if (!userName || !communityName || !inviterName || !verificationUrl || !userEmail || !temporaryPassword) {
        throw new Error(
            "userName, communityName, inviterName, verificationUrl, userEmail and temporaryPassword are required"
        );
    }

    const sanitizedVerificationUrl = verificationUrl.replace(/["'<>]/g, "");

    return `
        <!DOCTYPE html>
        <html lang="es">
        <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <title>Invitación a ${communityName} — hive</title>
        <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;600;700&display=swap" rel="stylesheet">
        <style>
            ${loadTemplateCSS("bulkInvitation.css")}
            
        </style>
        </head>
        <body>
            <div class="wrap">
            <!-- ENCABEZADO -->
            <div class="frame">
                <h1 class="title title-bulk">TE DAMOS LA BIENVENIDA</h1>
                <hr class="divider divider-bulk" />
                ${emailLogo()}
                <h4 class="intro-bulk">ÚNETE A <span class="strong-bulk">${communityName}</span></h4>

                <!-- BLOQUE DE INVITACIÓN -->
                <div class="card bg-blue">
                <h2 class="title-blue">INVITACIÓN A COMUNIDAD</h2>
                <hr class="divider border-dark" />
                <p class="confirm-text">
                    ¡Hola <strong>${userName}</strong>!<br><br>
                    <span class="inviter-name">${inviterName}</span> te ha invitado a formar parte de 
                    <span class="community-name">${communityName}</span> en hive.
                </p>
                
                <!-- CREDENCIALES -->
                <div class="credentials-box">
                    <h3>Tus credenciales de acceso</h3>
                    <div class="credential-item">
                        <span class="credential-label">Email:</span>
                        <span class="credential-value">${userEmail}</span>
                    </div>
                    <div class="credential-item">
                        <span class="credential-label">Contraseña temporal:</span>
                        <span class="credential-value">${temporaryPassword}</span>
                    </div>
                </div>
                
                <p class="warning-text">
                    ⚠️ Por seguridad, te recomendamos cambiar tu contraseña después de iniciar sesión por primera vez.
                </p>
                
                <p class="confirm-text">
                    Para activar tu cuenta y unirte a la comunidad, haz click en el siguiente botón:
                </p>
                <div class="note">
                    <a href="${sanitizedVerificationUrl}" class="btn btn-accept margin-button"
                    >Confirmar y Unirme</a
                    >
                </div>
                <p class="confirm-text">
                    Si no esperabas esta invitación, puedes ignorar este mensaje.
                </p>
                </div>


                ${contactInfo()}

                ${socialIcons()}

                </div>
                ${emailFooter()}
            </div>
        </body>
        </html>
`;
};
