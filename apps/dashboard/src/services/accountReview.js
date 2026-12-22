// Etapa 2: aprobación de cuentas (solo super_admin)
import { api } from "@/utils/api";

const errorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

export async function getAccountsForReview({ status = "pending", page = 1, limit = 20, search = "" } = {}) {
  try {
    const { data } = await api.get("/admin/accounts/review", {
      params: { status, page, limit, ...(search ? { search } : {}) },
    });
    return data;
  } catch (error) {
    throw new Error(errorMessage(error, "No pudimos traer las solicitudes"));
  }
}

export async function reviewAccount(userId, decision, reason) {
  try {
    const { data } = await api.patch(`/admin/accounts/${userId}/review`, { decision, reason });
    return data?.data;
  } catch (error) {
    throw new Error(errorMessage(error, "No pudimos guardar la decisión"));
  }
}
