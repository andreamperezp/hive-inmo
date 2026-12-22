/**
 * Información de contacto común para templates de email.
 * Solo se muestra si SUPPORT_EMAIL está configurado.
 */
export const contactInfo = () => {
  const email = process.env.SUPPORT_EMAIL;
  if (!email) return "";
  return `
        <!-- CONTACTO -->
        <div class="card">
            <h2 style="color: #22262A" class="title">
                CONTACTO
            </h2>
            <hr class="divider" />
                <strong class="contact-item">
                    ${email}
                </strong>
        </div>
    `;
};
