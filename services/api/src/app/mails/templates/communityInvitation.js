import { loadTemplateCSS } from "../utils/cssLoader.js";
import {
  emailFooter,
  emailLogo,
  userBanner,
  userBannerStyles,
} from "../components/index.js";

/**
 * Community invitation template - Nueva versión con modelo solicitud.html
 */
export const communityInvitationTemplate = (
  inviterName,
  communityName,
  invitationUrl,
  rejectUrl,
  communityAvatar = null,
  membersCount = 1
) => {
  if (!inviterName || !communityName || !invitationUrl || !rejectUrl) {
    throw new Error(
      "Inviter name, community name, invitation URL and reject URL are required"
    );
  }

  const sanitizedAcceptUrl = invitationUrl.replace(/["'<>]/g, "");
  const sanitizedRejectUrl = rejectUrl.replace(/["'<>]/g, "");

  return `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Invitación a comunidad — APIA</title>
    <style>
        ${loadTemplateCSS("communityInvitation.css")}
        ${userBannerStyles({ avatar: communityAvatar, type: "community" })}
    </style>
</head>
<body>
    <div class="wrap">
        <div class="frame">
        ${emailLogo()}
            <div class="card bg-blue">
                <div class="title titleRequest">INVITACIÓN A COMUNIDAD</div>
                <hr class="divider" />
                <div class="intro">
                    ¡Hola!
                    <strong>${inviterName} te ha invitado a unirte a ${communityName}</strong>
                    en la plataforma de APIA
                </div>
                
                ${userBanner({
                  name: communityName,
                  avatar: communityAvatar,
                  type: "community",
                  membersCount: membersCount,
                })}
                
                <div class="actions">
                    <a href="${sanitizedAcceptUrl}" class="btn btn-accept">Aceptar invitación</a>
                    <a href="${sanitizedRejectUrl}" class="btn btn-reject">Rechazar invitación</a>
                </div>
                
                <div class="note">
                    Esta invitación expirará en 7 días.<br />
                    Saludos,<br />
                    Equipo de APIA
                </div>
            </div>
            </div>
              ${emailFooter()}
    </div>
</body>
</html>
`;
};

export const communityInvitationSubject = (communityName) => {
  return `Invitación a la comunidad ${communityName}`;
};
