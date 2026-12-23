// Auth service: login, register, etc. (client-only)
import { api } from '@/utils/api';
import { API_URL } from "@/utils/apiUrl";

export async function updateUserStatus(userId, isActive) {
  if (!userId && userId !== 0) throw new Error('userId is required');
  try {
    const { data } = await api.patch(`/admin/users/${userId}/status`, { isActive: Boolean(isActive) });
    return data?.data || data;
  } catch (error) {
    const message = error?.response?.data?.message || error?.message || 'Error al actualizar estado de usuario';
    throw new Error(message);
  }
}
export async function login(email, password) {
  try {
    const response = await fetch(
      `${API_URL}/auth/login`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
        credentials: "include",
      }
    );

    if (!response.ok) {
      // Cada falla con su causa real (antes todo decía "Credenciales inválidas")
      if (response.status === 401 || response.status === 400) throw new Error("Credenciales inválidas");
      if (response.status === 429) throw new Error("Demasiados intentos. Esperá unos minutos y probá de nuevo.");
      if (response.status === 404) throw new Error(`No encontramos la API en ${API_URL}. Revisá VITE_API_URL.`);
      throw new Error(`La API respondió con un error (${response.status}). Revisá la ventana de la API.`);
    }

    const data = await response.json();
    const roleCandidate =
      data?.user?.roleKey ||
      data?.user?.role ||
      data?.roleKey ||
      data?.role;
    const role = typeof roleCandidate === "string" ? roleCandidate.toLowerCase() : undefined;
    const allowedAdminRoles = new Set(["super_admin"]);
    if (!role || !allowedAdminRoles.has(role)) {
      throw new Error("Acceso restringido: solo administradores pueden ingresar");
    }
    return data;
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(`No pudimos conectar con la API (${API_URL}). Revisá que esté corriendo.`);
    }
    const message = error?.message || "Login fallido, por favor intentá nuevamente";
    throw new Error(message);
  }
}
export async function deleteUser(userId) {
  if (!userId && userId !== 0) throw new Error('userId is required');
  try {
    const { data } = await api.delete(`/admin/users/${userId}`);
    return data?.data || data;
  } catch (error) {
    const message = error?.message || "Error al eliminar usuario";
    throw new Error(message);
  }
}

