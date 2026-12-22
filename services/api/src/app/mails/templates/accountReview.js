import { loadTemplateCSS } from "../utils/cssLoader.js";
import { emailFooter, emailLogo } from "../components/index.js";
const sanitizeText = (text) =>
  String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const accountApprovedSubject = "Tu cuenta de hive fue aprobada";
export const accountRejectedSubject = "Sobre tu solicitud en hive";

const layout = (title, body) => `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${title} — hive</title>
    <style>${loadTemplateCSS("baseTemplate.css")}</style>
</head>
<body>
    <div class="wrap">
        <div class="frame">
            ${emailLogo()}
            <div class="card bg-blue">
                <div class="title titleRequest">${title}</div>
                <hr class="divider" />
                ${body}
            </div>
        </div>
        ${emailFooter()}
    </div>
</body>
</html>`;

export const accountApprovedTemplate = (userName, loginUrl) =>
  layout(
    "tu cuenta está aprobada",
    `<div class="intro">Hola <strong>${sanitizeText(userName)}</strong>, el equipo de hive revisó tus datos y tu cuenta ya está habilitada.</div>
     <div class="note">Desde ahora podés publicar, comentar, escribir mensajes y sumar contactos. Tu perfil muestra la insignia de cuenta verificada.</div>
     ${loginUrl ? `<div class="note"><a href="${loginUrl}">Entrar a hive</a></div>` : ""}
     <div class="note">Saludos,<br>Equipo de hive</div>`
  );

export const accountRejectedTemplate = (userName, reason) =>
  layout(
    "sobre tu solicitud",
    `<div class="intro">Hola <strong>${sanitizeText(userName)}</strong>, revisamos tu solicitud y por ahora no pudimos habilitar tu cuenta.</div>
     ${reason ? `<div class="note"><strong>Motivo:</strong> ${sanitizeText(reason)}</div>` : ""}
     <div class="note">Si creés que es un error, respondé este correo y lo revisamos.<br>Saludos,<br>Equipo de hive</div>`
  );
