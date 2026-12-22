// Dirección del panel de administración de hive.
// Solo se aceptan direcciones locales o de hive; cualquier otra (por ejemplo,
// un dominio del proveedor anterior) se reemplaza por la dirección local.
const DEFAULT_ADMIN_URL = "http://localhost:5173";
const ALLOWED = /localhost|127\.0\.0\.1|hive/i;

export function getAdminUrl() {
  const raw = (process.env.NEXT_PUBLIC_ADMIN_URL || "").trim();
  if (!raw || !ALLOWED.test(raw)) return DEFAULT_ADMIN_URL;
  return raw.replace(/\/+$/, "");
}
