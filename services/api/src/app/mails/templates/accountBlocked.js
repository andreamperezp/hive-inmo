import { loadTemplateCSS } from "../utils/cssLoader.js";
import { emailFooter, emailLogo } from "../components/index.js";

export const accountBlockedSubject = "Cuenta Suspendida - APIA";

export const accountBlockedTemplate = (userName) => {
  return `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Cuenta Bloqueada — APIA</title>
    <style>
        ${loadTemplateCSS("baseTemplate.css")}
    </style>
</head>
<body>
    <div class="wrap">
        <div class="frame">
            ${emailLogo()}
            <div class="card bg-blue">
                <div class="title titleRequest">CUENTA BLOQUEADA</div>
                <hr class="divider" />
                <div class="intro">
                    Hola <strong>${userName}</strong>,
                    Tu cuenta fue bloqueada por tiempo indeterminado porque superaste el número de advertencias posibles,  incumpliendo nuestras normas en reiteradas ocasiones.
                </div>
                
                <div class="note">
                    <strong>¿Qué significa esto?</strong><br>
                    • No podrás acceder a tu cuenta<br>
                    • Tus publicaciones no serán visibles<br>
                    • No recibirás notificaciones de la plataforma
                </div>
                
                <div class="note">
                    Si crees que se trata de un error comunicate con soporte.<br>
                    Saludos,<br>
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
