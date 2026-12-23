// Anuncios de intercambio cargados por el equipo (solo super_admin)
import { api } from "@/utils/api";

const fail = (error, fallback) => {
  const err = new Error(error?.response?.data?.message || error?.message || fallback);
  err.fields = error?.response?.data?.fields || null;
  return err;
};

export async function listAds(status) {
  try {
    const { data } = await api.get("/admin/ads", { params: status && status !== "all" ? { status } : {} });
    return data;
  } catch (error) {
    throw fail(error, "No pudimos traer los anuncios");
  }
}

export async function createAd(payload) {
  try {
    const { data } = await api.post("/admin/ads", payload);
    return data?.data;
  } catch (error) {
    throw fail(error, "No pudimos guardar el anuncio");
  }
}

export async function updateAd(id, payload) {
  try {
    const { data } = await api.put(`/admin/ads/${id}`, payload);
    return data?.data;
  } catch (error) {
    throw fail(error, "No pudimos guardar los cambios");
  }
}

export async function setAdPaused(id, paused) {
  try {
    const { data } = await api.patch(`/admin/ads/${id}/pause`, { paused });
    return data?.data;
  } catch (error) {
    throw fail(error, "No pudimos cambiar el estado");
  }
}

export async function deleteAd(id) {
  try {
    await api.delete(`/admin/ads/${id}`);
  } catch (error) {
    throw fail(error, "No pudimos eliminar el anuncio");
  }
}

// Cantidad de anuncios que terminan pronto (número del menú)
export async function getEndingSoonCount() {
  const { data } = await api.get("/admin/ads/ending-soon");
  return Number(data?.count || 0);
}
