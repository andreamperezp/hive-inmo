import { EMAIL_ASSETS } from "../../config/assets.js";

/**
 * Sanitiza texto para prevenir XSS en emails
 */
const sanitizeText = (text) => {
  return text.replace(/[<>&"']/g, (match) => {
    const entities = {
      "<": "&lt;",
      ">": "&gt;",
      "&": "&amp;",
      '"': "&quot;",
      "'": "&#x27;",
    };
    return entities[match];
  });
};

/**
 * Genera los estilos CSS inline para el banner
 * @param {Object} params
 * @param {string|null} params.banner - URL del banner
 * @param {string|null} params.avatar - URL del avatar
 * @param {string} params.type - Tipo: 'user' o 'community'
 * @returns {string} CSS inline
 */
export const userBannerStyles = ({
  banner = null,
  avatar = null,
  type = "user",
}) => {
  const bannerStyle = banner ? `background-image: url('${banner}');` : "";
  const avatarUrl = avatar || EMAIL_ASSETS.FALLBACK_IMAGE;
  const avatarStyle = `background-image: url('${avatarUrl}'); background-size: cover; background-position: center;`;

  let styles = "";

  if (type === "user" && banner) {
    styles += `.user-banner-header { ${bannerStyle} }`;
  }

  styles += `.avatar { ${avatarStyle} }`;

  return styles;
};

/**
 * Componente reutilizable para banner de usuario/comunidad en emails
 * @param {Object} params
 * @param {string} params.name - Nombre del usuario/comunidad
 * @param {string|null} params.avatar - URL del avatar (opcional)
 * @param {string|null} params.banner - URL del banner (opcional, solo para usuarios)
 * @param {string} params.type - Tipo: 'user' o 'community' (default: 'user')
 * @param {string|null} params.role - Rol del usuario (opcional)
 * @param {string|null} params.verifiedText - Texto de verificación (opcional)
 * @param {number|null} params.membersCount - Cantidad de miembros (solo para comunidades)
 * @param {string|null} params.adminInfo - Info del admin (opcional)
 * @param {string|null} params.role - Texto del rol a mostrar (opcional)
 * @param {string|null} params.roleKey - Role key del usuario: 'empresa', 'parque_industrial', etc. (opcional, para mostrar insignia)
 * @returns {string} HTML del banner
 */
export const userBanner = ({
  name,
  avatar = null,
  banner = null,
  type = "user",
  role = null,
  verifiedText = null,
  membersCount = null,
  adminInfo = null,
  roleKey = "parque_industrial",
}) => {
  const sanitizedName = sanitizeText(name);
  const bannerClass = type === "community" ? "community-banner" : "user-banner";
  const contentClass =
    type === "community" ? "community-banner-content" : "user-banner-content";
  const nameClass = type === "community" ? "community-name" : "name";

  // URL del avatar (usar fallback si no hay)
  const avatarUrl = avatar || EMAIL_ASSETS.FALLBACK_IMAGE;

  // Determinar qué insignia mostrar según el roleKey o role
  // Si roleKey está presente, usarlo; si no, verificar si role es un role key válido
  const effectiveRoleKey =
    roleKey ||
    (role === "empresa" || role === "parque_industrial" ? role : null);
  const showInsigniaEmpresa = effectiveRoleKey === "empresa";
  const showInsigniaParque = effectiveRoleKey === "parque_industrial";

  // Estructura HTML según el tipo
  if (type === "community") {
    // Banner de comunidad (simple, sin header, avatar izq + info der con table)
    return `
                <div class="${bannerClass}">
                    <div class="${contentClass}">
                        <table cellpadding="0" cellspacing="0" border="0" width="100%">
                            <tr>
                                <td class="user-banner-avatar" valign="middle" width="80">
                                    <div class="avatar" style="background-image: url('${avatarUrl}'); background-size: cover; background-position: center;"></div>
                                </td>
                                <td class="community-info" valign="middle">
                                    <div class="${nameClass}">${sanitizedName}</div>
                                    ${
                                      membersCount !== null
                                        ? `<div class="role">${membersCount} miembro${
                                            membersCount !== 1 ? "s" : ""
                                          }</div>`
                                        : ""
                                    }
                                    ${
                                      adminInfo
                                        ? `<div class="verified">${sanitizeText(
                                            adminInfo
                                          )}</div>`
                                        : ""
                                    }
                                </td>
                            </tr>
                        </table>
                    </div>
                </div>
    `;
  } else {
    // Banner de usuario (con header y avatar a la izquierda del nombre)
    // Construir la línea de metadata (verified + role)
    const hasMetadata = verifiedText || role;
    const metadataHtml = hasMetadata
      ? `<div style="margin-top: 6px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            ${
              verifiedText
                ? `<span class="verified">${sanitizeText(verifiedText)}</span>`
                : ""
            }
            ${
              role
                ? `<span class="role" style="margin: 0;">${sanitizeText(
                    role
                  )}</span>`
                : ""
            }
         </div>`
      : "";

    return `
                <div class="${bannerClass}">
                    <div class="user-banner-header">
                    </div>
                    
                    <div class="${contentClass}">
                        <div class="user-banner-avatar">
                            <div class="avatar" style="background-image: url('${avatarUrl}'); background-size: cover; background-position: center;"></div>
                        </div>
                        <div style="display: inline-block; vertical-align: middle;">
                            <div style="display: flex; align-items: center; gap: 6px;">
                                <span class="${nameClass}">${sanitizedName}</span>${
      showInsigniaEmpresa
        ? `<img src="${EMAIL_ASSETS.INSIGNIA_EMPRESA}" alt="Insignia Empresa" width="20" height="20" style="flex-shrink: 0;" />`
        : ""
    }${
      showInsigniaParque
        ? `<img src="${EMAIL_ASSETS.INSIGNIA_PARQUE}" alt="Insignia Parque" width="20" height="20" style="flex-shrink: 0;" />`
        : ""
    }
                            </div>
                            ${metadataHtml}
                        </div>
                    </div>
                </div>
    `;
  }
};
