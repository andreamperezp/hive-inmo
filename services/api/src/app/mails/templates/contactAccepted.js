import { loadTemplateCSS } from "../utils/cssLoader.js";
import {
  emailFooter,
  emailLogo,
  userBanner,
  userBannerStyles,
} from "../components/index.js";

export const contactAcceptedSubject = (accepterName) =>
  `${accepterName} aceptó tu solicitud de contacto en APIA`;

export const contactAcceptedTemplate = (
  accepterName,
  accepterRole,
  accepterAvatar = null,
  accepterBanner = null
) => {
  const roleText =
    accepterRole === "empresa"
      ? "Empresa"
      : accepterRole === "parque_industrial"
      ? "Parque Industrial"
      : "Usuario";
  const verifiedText =
    accepterRole === "empresa"
      ? "Empresa verificada"
      : accepterRole === "parque_industrial"
      ? "Parque verificado"
      : "Usuario verificado";

  return `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Solicitud aceptada — APIA</title>
    <style>
        ${loadTemplateCSS("contactAccepted.css")}
        ${userBannerStyles({
          banner: accepterBanner,
          avatar: accepterAvatar,
          type: "user",
        })}
    </style>
</head>
<body>
    <div class="wrap">
    <div class="frame">
      ${emailLogo()}
            <div class="card bg-blue">
                <div class="title">SOLICITUD DE CONTACTO ACEPTADA</div>
                <hr class="divider" />
                <div class="intro">
                    ¡Hola!
                    <strong>${accepterName} ha aceptado tu solicitud, ahora eres parte de su red</strong>
                    en la plataforma de APIA
                </div>
                
                ${userBanner({
                  name: accepterName,
                  avatar: accepterAvatar,
                  banner: accepterBanner,
                  type: "user",
                  verifiedText: verifiedText,
                })}
                
                <div class="actions">
                    <a href="${
                      process.env.FRONTEND_URL || "https://apia.com"
                    }/red/contactos" class="btn btn-accept">Ver Mis Contactos</a>
                </div>
                
                <div class="note">
                    ¡Ya están conectados! Ahora pueden colaborar y expandir su red profesional.<br />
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
