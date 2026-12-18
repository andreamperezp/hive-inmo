import { EMAIL_ASSETS } from '../../config/assets.js';

/**
 * Footer común para todos los templates de email
 */
export const emailFooter = () => {
    return `
        <!-- FOOTER -->
        <div class="apia-footer">
            <img
                src="${EMAIL_ASSETS.FOOTER}" 
                alt="APIA - Asociación de Parques Industriales Argentinos"
                style="width: 80%; height: auto; display: block; margin: 0 auto"
            />
        </div>
        <div class="sub-footer">
    `;
};