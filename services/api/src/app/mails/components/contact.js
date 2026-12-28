/**
 * Información de contacto común para templates de email.
 * El correo sale de utils/supportEmail.js (hoy es de prueba: ver el aviso ahí).
 */
import { supportEmail } from '../../utils/supportEmail.js';

export const contactInfo = () => {
  const email = supportEmail();
  if (!email) return "";
  return `
        <!-- CONTACTO -->
        <div class="card">
            <h2 style="color: #22262A" class="title">
                Contacto
            </h2>
            <hr class="divider" />
                <strong class="contact-item">
                    ${email}
                </strong>
        </div>
    `;
};
