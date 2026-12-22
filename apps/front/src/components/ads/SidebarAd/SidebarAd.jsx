"use client";
import styles from "./SidebarAd.module.scss";
import useAdTracking from "../useAdTracking";

// Banner de la columna derecha (solo computadora).
export default function SidebarAd({ ad, preview = false }) {
  const { ref, onClick } = useAdTracking(preview ? null : ad?.id);
  if (!ad) return null;
  const Tag = preview ? "div" : "a";
  const linkProps = preview
    ? {}
    : { href: ad.linkUrl, target: "_blank", rel: "noopener noreferrer sponsored", onClick };

  return (
    <div ref={ref} className={styles.wrap}>
      <div className={styles.label}>Publicidad</div>
      <Tag {...linkProps} className={styles.card} aria-label={`Publicidad de ${ad.advertiser}`}>
        {ad.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={ad.imageUrl} alt={ad.title} loading="lazy" />
        ) : (
          <div className={styles.placeholder}>Imagen del anuncio</div>
        )}
        <div className={styles.text}>
          <b>{ad.title}</b>
          <span>{ad.advertiser}</span>
        </div>
      </Tag>
    </div>
  );
}
