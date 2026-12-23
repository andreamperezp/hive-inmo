import { loadTemplateCSS } from "../utils/cssLoader.js";
import {
  emailFooter,
  emailLogo,
  userBanner,
  userBannerStyles,
} from "../components/index.js";

export const communityJoinRequestSubject = (userName, communityName) =>
  `${userName} solicita unirse a ${communityName}`;

export const communityJoinRequestTemplate = (
  userName,
  userRole,
  communityName,
  userAvatar = null,
  userBannerUrl = null
) => {
  const roleText =
    userRole === "empresa"
      ? "Inmobiliaria"
      : userRole === "parque_industrial"
      ? "Inmobiliaria"
      : "Usuario";
  const verifiedText =
    userRole === "empresa"
      ? "Inmobiliaria verificada"
      : userRole === "parque_industrial"
      ? "Inmobiliaria verificada"
      : "Usuario verificado";

  return `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Solicitud de ingreso — hive</title>
    <style>
        ${loadTemplateCSS("communityJoinRequest.css")}
        ${userBannerStyles({
          banner: userBannerUrl,
          avatar: userAvatar,
          type: "user",
        })}
    </style>
</head>
<body>
    <div class="wrap">
      <div class="frame">
          ${emailLogo()}
            <div class="card bg-blue">
                <div class="title titleRequest">SOLICITUD DE INGRESO</div>
                <hr class="divider" />
                <div class="intro">
                    ¡Hola!
                    <strong>${userName} ha solicitado unirse a ${communityName}</strong>
                    en hive
                </div>
                
                ${userBanner({
                  name: userName,
                  avatar: userAvatar,
                  banner: userBannerUrl,
                  type: "user",
                  verifiedText: verifiedText,
                })}
                
                <div class="actions">
                    <a href="${
                      process.env.FRONTEND_URL || "http://localhost:3000"
                    }/comunidades/administrar" class="btn btn-accept">Aceptar solicitud</a>
                    <a href="${
                      process.env.FRONTEND_URL || "http://localhost:3000"
                    }/comunidades/administrar" class="btn btn-reject">Rechazar solicitud</a>
                </div>
                
                <div class="note">
                    Esta invitación expirará en 7 días.<br />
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
