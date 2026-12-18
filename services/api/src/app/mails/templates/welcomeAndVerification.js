import { EMAIL_ASSETS } from "../../config/assets.js";
import { loadTemplateCSS } from "../utils/cssLoader.js";
import {
  emailFooter,
  emailLogo,
  socialIcons,
  contactInfo,
} from "../components/index.js";

export const welcomeAndVerificationSubject = (userName) =>
  `¡Bienvenido a APIA, ${userName}! - Confirma tu cuenta`;

export const welcomeAndVerificationTemplate = (verificationUrl) => {
  return `
        <!DOCTYPE html>
        <html lang="es">
        <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <title>Bienvenido a APIA — Confirma tu cuenta</title>
        <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;600;700&display=swap" rel="stylesheet">
        <style>
            ${loadTemplateCSS("welcomeAndVerification.css")}
            
        </style>
        </head>
        <body>
            <div class="wrap">
            <!-- ENCABEZADO -->
            <div class="frame">
                <h1 class="title title-welcome">TE DAMOS LA BIENVENIDA</h1>
                <hr class="divider divider-welcome" />
                ${emailLogo()}
                <h4 class="intro-welcome">CONOCÉ UNA <span class="strong-welcome">COMUNIDAD ÚNICA.</span></h4>

                <!-- BLOQUE DE CONFIRMACIÓN -->

                <div class="card bg-blue">
                <h2 class="title-blue">CONFIRMACIÓN DE CUENTA</h2>
                <hr class="divider border-dark" />
                <p class="confirm-text">
                    ¡Estás a sólo un paso de ser parte de APIA, para confirmar tu suscripción, haz click a continuación!
                </p>
                <div class="note">
                    <a href="${verificationUrl}" class="btn btn-accept margin-button"
                    >Confirmar Suscripción</a
                    >
                </div>
                <p class="confirm-text">
                    Si nunca te suscribiste, por favor ignora este mensaje.
                </p>
                </div>

                <!-- GALERÍA DE IMÁGENES -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:20px 0;">
                    <tr>
                        <!-- Imagen 1 -->
                        <td width="50%" align="center" valign="top" style="padding:2px;">
                        <img src="${
                          EMAIL_ASSETS.IMG2
                        }" alt="Evento APIA 1" width="100%" style="display:block; border-radius:6px;" />
                        </td>
                        <!-- Imagen 2 -->
                        <td width="50%" align="center" valign="top" style="padding:2px;">
                        <img src="${
                          EMAIL_ASSETS.IMG3
                        }" alt="Evento APIA 2" width="100%" style="display:block; border-radius:6px;" />
                        </td>
                    </tr>
                    <tr>
                        <!-- Imagen grande ocupa toda la fila -->
                        <td colspan="2" align="center" valign="top" style="padding:2px;">
                        <img src="${
                          EMAIL_ASSETS.IMG1
                        }" alt="Parque Industrial" width="100%" style="display:block; border-radius:6px;" />
                        </td>
                    </tr>
                </table>

                ${contactInfo()}

                ${socialIcons()}

                </div>
                ${emailFooter()}
            </div>
        </body>
        </html>
`;
};
