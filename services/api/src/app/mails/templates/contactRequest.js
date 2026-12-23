import { loadTemplateCSS } from "../utils/cssLoader.js";
import {
  emailFooter,
  emailLogo,
  userBanner,
  userBannerStyles,
} from "../components/index.js";

export const contactRequestSubject = (senderName) =>
  `${senderName} quiere conectar contigo en hive`;

export const contactRequestTemplate = (
  senderName,
  senderRole,
  senderAvatar = null,
  senderBanner = null
) => {
  const roleText =
    senderRole === "empresa"
      ? "Inmobiliaria"
      : senderRole === "parque_industrial"
      ? "Inmobiliaria"
      : "Usuario";
  const verifiedText =
    senderRole === "empresa"
      ? "Inmobiliaria verificada"
      : senderRole === "parque_industrial"
      ? "Inmobiliaria verificada"
      : "Usuario verificado";

  return `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Solicitud de contacto — hive</title>
    <style>
        ${loadTemplateCSS("contactRequest.css")}
        ${userBannerStyles({
          banner: senderBanner,
          avatar: senderAvatar,
          type: "user",
        })}
    </style>
</head>
<body>
    <div class="wrap">
     <div class="frame">
            ${emailLogo()}
            <div class="card bg-blue">
                <div class="titleRequest">SOLICITUD DE CONTACTO</div>
                <hr class="divider" />
                
                <div class="intro">
                    ¡Hola!
                    <strong>${senderName} ha solicitado formar parte de tu red</strong>
                    en hive
                </div>
                
                ${userBanner({
                  name: senderName,
                  avatar: senderAvatar,
                  banner: senderBanner,
                  type: "user",
                  verifiedText: verifiedText,
                })}
                
                <div class="actions">
                    <a href="${
                      process.env.FRONTEND_URL || "http://localhost:3000"
                    }/red/solicitudes" class="btn btn-accept btn-accept-request">Aceptar solicitud</a>
                    <a href="${
                      process.env.FRONTEND_URL || "http://localhost:3000"
                    }/red/solicitudes" class="btn btn-reject">Rechazar solicitud</a>
                </div>
                
                <div class="note">
                    Esta invitación expirará en  días.<br />
                    Saludos,<br />
                    Equipo de hive
                </div>
            </div>
            </div>
            ${emailFooter()}
    </div>
</body>
</html>
`;
};
