"use client";
import styles from "./SponsoredPost.module.scss";
import useAdTracking from "../useAdTracking";

const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter((w) => w && !/^(de|del|la|las|los|el|y|e)$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "AD";

// Anuncio dentro del feed, con formato de publicación y la etiqueta "Publicidad".
export default function SponsoredPost({ ad, preview = false }) {
  const { ref, onClick } = useAdTracking(preview ? null : ad?.id);
  if (!ad) return null;
  const linkProps = preview
    ? {}
    : ad.linkUrl?.startsWith("/")
      ? { href: ad.linkUrl, onClick } // sección de hive: misma pestaña
      : { href: ad.linkUrl, target: "_blank", rel: "noopener noreferrer sponsored", onClick };
  const Tag = preview ? "div" : "a";

  return (
    <article ref={ref} className={styles.card} aria-label={`Publicidad de ${ad.advertiser}`}>
      <header className={styles.header}>
        <div className={styles.avatar}>{initials(ad.advertiser)}</div>
        <div>
          <div className={styles.name}>{ad.advertiser}</div>
          <div className={styles.tag}>
            <i aria-hidden="true" />
            Publicidad
          </div>
        </div>
      </header>
      {ad.body && <p className={styles.body}>{ad.body}</p>}
      <Tag {...linkProps} className={styles.media}>
        {ad.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={ad.imageUrl} alt={ad.title} loading="lazy" />
        ) : (
          <div className={styles.placeholder}>Imagen del anuncio</div>
        )}
      </Tag>
      <Tag {...linkProps} className={styles.cta}>
        <div className={styles.ctaText}>
          <b>{ad.title}</b>
          {ad.domain && <small>{ad.domain}</small>}
        </div>
        <span className={styles.button}>{ad.ctaText || "Ver más"}</span>
      </Tag>
    </article>
  );
}
