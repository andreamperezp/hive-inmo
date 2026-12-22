import { EMAIL_ASSETS } from "../../config/assets.js";
import { loadTemplateCSS } from "../utils/cssLoader.js";
import { emailFooter, emailLogo } from "../components/index.js";

/**
 * Warning notification email template
 */
export const warningNotificationSubject = (warningType) =>
  `Advertencia del Sistema - ${warningType} - hive`;

export const warningNotificationTemplate = (
  userName,
  warningType,
  warningContent,
  imageUrl = null,
  adminName
) => {
  return `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Advertencia del Sistema — hive</title>
    <style>
        ${loadTemplateCSS("baseTemplate.css")}
        ${loadTemplateCSS("warningNotification.css")}
    </style>
</head>
<body>
    <div class="wrap">
        <div class="frame">
            ${emailLogo()}
            <div class="card bg-blue">
                <div class="title titleRequest">TENES UNA NUEVA ADVERTENCIA</div>
                <hr class="divider" />
                
                <div class="intro">
                    <p>¡Hola <strong>${userName}</strong>! Tenés una nueva advertencia debido al incumplimiento de algunas normas de nuestra plataforma.</p>
                    
                    <div class="warning-content">
                        <p class="subtitle">Incumpliste una de nuestras normas</p>
                        <p class="subtitle-warning">${warningType}</p>
                        <div class="warning-description">${warningContent}</div>
                    </div>
                    ${
                      imageUrl
                        ? `
                    <div class="image-container">
                        <img src="${imageUrl}" alt="Imagen de advertencia" style="max-width: 100%; height: auto; border-radius: 8px; border: 1px solid rgba(0,0,0,0.1); border-bottom: 2px solid rgba(0,0,0,0.15);" />
                    </div>
                    `
                        : ""
                    }

                    <p>Si seguís incumpliendo las normas de la plataforma, serás bloqueado por tiempo indeterminado.</p>
                    ${
                      adminName
                        ? `<p class="admin-signature">— ${adminName}</p>`
                        : ""
                    }
                </div>
                
                <div class="note"></div>
            </div>
        </div>
        ${emailFooter()}
    </div>
</body>
</html>
`;
};
