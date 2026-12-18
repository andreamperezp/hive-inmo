import { loadTemplateCSS } from "../utils/cssLoader.js";
import { emailFooter, emailLogo, userBanner } from "../components/index.js";

export const communityRequestAcceptedSubject = (communityName) =>
  `¡Tu solicitud para unirte a ${communityName} fue aceptada!`;

export const communityRequestAcceptedTemplate = (
  communityName,
  adminName,
  membersCount
) => {
  return `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Solicitud aceptada — APIA</title>
    <style>
        ${loadTemplateCSS("communityRequestAccepted.css")}
    </style>
</head>
<body>
    <div class="wrap">
        <div class="frame">
         ${emailLogo()}
            <div class="card bg-blue">
                <div class="title titleRequest">YA SOS PARTE DE LA COMUNIDAD</div>
                <hr class="divider" />
                <div class="intro">
                    ¡Excelente noticia!
                    <strong>Tu solicitud para unirte a ${communityName} fue aceptada</strong>
                    por ${adminName} en la plataforma de APIA
                </div>
                
                ${userBanner({
                  name: communityName,
                  type: "community",
                  membersCount: membersCount,
                })}
                
                <div class="actions">
                    <a href="${
                      process.env.FRONTEND_URL || "https://apia.com"
                    }/comunidades/mis-comunidades" class="btn btn-accept">Ver Mis Comunidades</a>
                </div>
                
                <div class="note">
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
