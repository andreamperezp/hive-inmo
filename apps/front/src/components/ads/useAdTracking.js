"use client";
import { useEffect, useRef, useCallback } from "react";
import { trackAd } from "@/actions/ads/hiveAds";

// Cuenta una vista cuando al menos la mitad del anuncio estuvo en pantalla 1 segundo.
// Una sola vez por anuncio y por sesión del navegador.
export default function useAdTracking(adId) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !adId || typeof IntersectionObserver === "undefined") return;
    const key = `hive-ad-seen-${adId}`;
    try {
      if (sessionStorage.getItem(key)) return;
    } catch {}
    let timer = null;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          timer = setTimeout(() => {
            try {
              sessionStorage.setItem(key, "1");
            } catch {}
            trackAd(adId, "impression");
            observer.disconnect();
          }, 1000);
        } else if (timer) {
          clearTimeout(timer);
          timer = null;
        }
      },
      { threshold: 0.5 }
    );
    observer.observe(el);
    return () => {
      if (timer) clearTimeout(timer);
      observer.disconnect();
    };
  }, [adId]);

  const onClick = useCallback(() => {
    trackAd(adId, "click");
  }, [adId]);

  return { ref, onClick };
}
