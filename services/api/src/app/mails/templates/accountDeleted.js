import { loadTemplateCSS } from "../utils/cssLoader.js";
import { emailFooter, emailLogo } from "../components/index.js";

export const accountDeletedSubject = "Tu cuenta de hive ha sido eliminada";

export const accountDeletedTemplate = (userName) => {
  return `
        <!DOCTYPE html>
        <html lang="es">
        <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <title>Cuenta Eliminada - hive</title>
        <style>
            ${loadTemplateCSS("baseTemplate.css")}
        </style>
        </head>
        <body>
            <div class="wrap">
                <div class="frame">
                        ${emailLogo()}
                    <div class="card bg-blue">
                        <h1 class="title titleRequest">CUENTA ELIMINADA</h1>
                        <hr class="divider" />
                        <p class="intro">
                            Hola <strong>${userName}</strong>
                            Tu cuenta fue eliminada de forma definitiva debido a múltiples infracciones de nuestras normas.
                        </p>
                        <p class="alert-text">
                            No podrás volver a utilizar tu cuenta en nuestra plataforma. 
                        </p>
                    </div>
                    <div class="info-box">
                        <p>Si crees que se trata de un error<br> comunicate con soporte.</p>
                        <p>Saludos,<br>
                        Equipo de hive </p>
                    </div>
                </div>        
                 ${emailFooter()}
            </div>
        </body>
        </html>
`;
};
