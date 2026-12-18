import { EMAIL_ASSETS } from "../../config/assets.js";

/**
 * Logo común para todos los templates de email
 */
export const emailLogo = () => {
  return `
        <div class="logo">
            <img src="${EMAIL_ASSETS.LOGO}" alt="Logo APIA" />
        </div>
    `;
};
