import { EMAIL_ASSETS } from "../../config/assets.js";
import { loadTemplateCSS } from "../utils/cssLoader.js";
import {
  emailFooter,
  emailLogo,
  socialIcons,
  contactInfo,
} from "../components/index.js";

export const welcomeAndVerificationSubject = (userName) =>
  `¡Bienvenido a hive, ${userName}! - Confirma tu cuenta`;

export const welcomeAndVerificationTemplate = (verificationUrl) => {
  return `
        <!DOCTYPE html>
        <html lang="es">
        <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <title>Bienvenido a hive — Confirma tu cuenta</title>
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
                    ¡Estás a sólo un paso de ser parte de hive, para confirmar tu suscripción, haz click a continuación!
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


                ${contactInfo()}

                ${socialIcons()}

                </div>
                ${emailFooter()}
            </div>
        </body>
        </html>
`;
};
