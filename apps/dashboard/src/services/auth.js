// Auth service: login, register, etc. (client-only)
import { api } from '@/utils/api';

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
      `${import.meta.env.VITE_API_URL}/auth/login`,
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
      let message = "Login fallido";
      try {
        message = "Credenciales inválidas";
      } catch {
        // ignore json parse errors
      }
      throw new Error(message);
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

