"use server";

import { serverApi } from "@/lib/api";

const EMPTY = { feed: [], left: null, rightTop: null, rightBottom: null, feedEvery: 5 };

// Anuncios vigentes cargados por el equipo de hive desde el panel.
export async function getActiveAds() {
  try {
    const response = await serverApi.get("/ads/active");
    return { ...EMPTY, ...(response.data?.data || {}) };
  } catch (error) {
    console.error("No pudimos traer los anuncios", error?.response?.status || error?.message);
    return EMPTY;
  }
}

// Registra una vista o un clic. Nunca interrumpe al usuario si falla.
export async function trackAd(id, kind) {
  if (!id || !["impression", "click"].includes(kind)) return;
  try {
    await serverApi.post(`/ads/${id}/${kind}`);
  } catch {
    // sin aviso: las métricas no deben molestar al usuario
  }
}
