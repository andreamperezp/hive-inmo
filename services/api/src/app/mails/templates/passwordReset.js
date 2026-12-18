import { EMAIL_ASSETS } from "../../config/assets.js";
import { loadTemplateCSS } from "../utils/cssLoader.js";
import {
  emailFooter,
  emailLogo,
  socialIcons,
  contactInfo,
} from "../components/index.js";

/**
 * Password reset template
 */
export const passwordResetTemplate = (resetUrl) => {
  if (!resetUrl || typeof resetUrl !== "string") {
    throw new Error("Reset URL is required and must be a string");
  }

  const sanitizedUrl = resetUrl.replace(/["'<>&]/g, (match) => {
    const entities = {
      '"': "&quot;",
      "'": "&#x27;",
      "<": "&lt;",
      ">": "&gt;",
      "&": "&amp;",
    };
    return entities[match];
  });

  return `
        <!DOCTYPE html>
        <html lang="es">
        <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <title>Recuperar contraseña — APIA</title>
        <style>
            ${loadTemplateCSS("passwordReset.css")}
        </style>
        </head>
        <body>
            <div class="wrap">
                <div class="frame">
                    <!-- LOGO -->
                    <div class="logo-margin">
                        ${emailLogo()}
                    </div>
                    <!-- BLOQUE DE RECUPERACIÓN -->
                    <div class="card bg-blue">
                    <h2 class="title font-title">RESTABLECER CONTRASEÑA</h2>
                    <hr class="divider" />
                    <p class="reset-text">
                        Recibimos una solicitud para restablecer tu contraseña.
                        Haz clic en el siguiente enlace para crear una nueva contraseña.
                    </p>
                    <div class="note">
                        <a href="${sanitizedUrl}" class="btn btn-accept">Cambiar Contraseña</a>
                    </div>

                    <!-- INFORMACIÓN DE SEGURIDAD -->
                    <ul class="security-list">
                        <li>
                            <span class="security-text">Seguro</span>
                            <span class="security-icon">
                                <img src="${
                                  EMAIL_ASSETS.ICON_CHECK
                                }" alt="✓" width="24" height="24" style="display: block;" />
                            </span>
                        </li>
                        <li>
                            <span class="security-text">Fácil</span>
                            <span class="security-icon">
                                <img src="${
                                  EMAIL_ASSETS.ICON_CHECK
                                }" alt="✓" width="24" height="24" style="display: block;" />
                            </span>
                        </li>
                        <li>
                            <span class="security-text">Rapido</span>
                            <span class="security-icon">
                                <img src="${
                                  EMAIL_ASSETS.ICON_CHECK
                                }" alt="✓" width="24" height="24" style="display: block;" />
                            </span>
                        </li>
                    </ul>

                    <!-- ENLACE ALTERNATIVO -->
                    <p class="alt-link-text">
                        Si el botón no funciona, copia este enlace en tu navegador:
                    </p>
                    <div class="alt-link">
                        ${sanitizedUrl}
                    </div>

                    </div>

                    ${socialIcons()}

                    ${contactInfo()}

                    </div>
                    ${emailFooter()}
            </div>
        </body>
        </html>
`;
};

export const passwordResetSubject = "Recuperar contraseña - APIA";
