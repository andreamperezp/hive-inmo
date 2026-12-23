// Dirección de la API de hive (desde el panel de administración).
// Si falta o apunta a un servidor que no es local ni de hive (por ejemplo, del
// proveedor anterior), se usa la API local.
const DEFAULT_API_URL = "http://localhost:3001/api/v1";
const ALLOWED = /localhost|127\.0\.0\.1|hive/i;

export function getApiUrl() {
  const raw = (import.meta.env.VITE_API_URL || "").trim();
  if (!raw || !ALLOWED.test(raw)) return DEFAULT_API_URL;
  return raw.replace(/\/+$/, "");
}

export const API_URL = getApiUrl();
