import { EMAIL_ASSETS } from "../../config/assets.js";

/**
 * Iconos de redes sociales comunes para templates de email
 */
export const socialIcons = () => {
  return `
        <!-- REDES SOCIALES -->
        <div class="social">
            <h2 class="title redes social-title">REDES</h2>
            <a href="https://www.facebook.com/people/apiaparques/100063881887968/" target="_blank" rel="noopener noreferrer"><img src="${EMAIL_ASSETS.ICON_FACEBOOK}" alt="Facebook" /></a>
            <a href="https://www.instagram.com/apia.parques/" target="_blank" rel="noopener noreferrer"><img src="${EMAIL_ASSETS.ICON_INSTAGRAM}" alt="Instagram" /></a>
            <a href="https://twitter.com/parquesindarg" target="_blank" rel="noopener noreferrer"><img src="${EMAIL_ASSETS.ICON_X}" alt="X" /></a>
            <a href="https://www.youtube.com/@apia.parques" target="_blank" rel="noopener noreferrer"><img src="${EMAIL_ASSETS.ICON_YOUTUBE}" alt="YouTube" /></a>
            <a href="https://ar.linkedin.com/company/apia-argentina" target="_blank" rel="noopener noreferrer"><img src="${EMAIL_ASSETS.ICON_LINKEDIN}" alt="LinkedIn" /></a>
        </div>
    `;
};
