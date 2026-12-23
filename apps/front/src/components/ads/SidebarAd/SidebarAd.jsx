"use client";
import styles from "./SidebarAd.module.scss";
import useAdTracking from "../useAdTracking";

// Anuncio de las columnas (solo computadora): "square" a la derecha, "tall" a la izquierda.
export default function SidebarAd({ ad, preview = false, shape = "square" }) {
  const { ref, onClick } = useAdTracking(preview ? null : ad?.id);
  if (!ad) return null;
  const Tag = preview ? "div" : "a";
  const linkProps = preview
    ? {}
    : ad.linkUrl?.startsWith("/")
      ? { href: ad.linkUrl, onClick } // sección de hive: misma pestaña
      : { href: ad.linkUrl, target: "_blank", rel: "noopener noreferrer sponsored", onClick };

  return (
    <div ref={ref} className={`${styles.wrap} ${shape === "tall" ? styles.tall : ""}`}>
      <div className={styles.label}>Publicidad</div>
      <Tag {...linkProps} className={styles.card} aria-label={`Publicidad de ${ad.advertiser}`}>
        {ad.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={ad.imageUrl} alt={ad.title} loading="lazy" />
        ) : (
          <div className={styles.placeholder}>Imagen del anuncio</div>
        )}
        {!ad.imageUrl?.startsWith("/ads/default-") && (
          <div className={styles.text}>
            <b>{ad.title}</b>
            <span>{ad.advertiser}</span>
          </div>
        )}
      </Tag>
    </div>
  );
}
