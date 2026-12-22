// Dirección de la web de hive (desde el panel de administración).
// Solo se aceptan direcciones locales o de hive; cualquier otra (por ejemplo,
// un dominio del proveedor anterior) se reemplaza por la dirección local.
const DEFAULT_APP_URL = "http://localhost:3000";
const ALLOWED = /localhost|127\.0\.0\.1|hive/i;

export function getAppUrl() {
  const raw = (import.meta.env.VITE_APP_URL || "").trim();
  if (!raw || !ALLOWED.test(raw)) return DEFAULT_APP_URL;
  return raw.replace(/\/+$/, "");
}
