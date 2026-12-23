import React from "react";
import styles from "./PagePicker.module.scss";

// Espacios de la página de inicio donde puede ir un anuncio
export const SLOT_INFO = {
  left: { name: "Banner largo · izquierda", short: "Banner largo izquierda", imageHint: "vertical (300 × 600 recomendado)" },
  right_top: { name: "Cuadrado · derecha arriba", short: "Cuadrado derecha arriba", imageHint: "cuadrada (600 × 600 recomendado)" },
  right_bottom: { name: "Cuadrado · derecha abajo", short: "Cuadrado derecha abajo", imageHint: "cuadrada (600 × 600 recomendado)" },
  feed: { name: "Feed", short: "Feed", imageHint: "horizontal (1200 × 660 recomendado)" },
};

const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter((w) => w && !/^(de|del|la|las|los|el|y|e)$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "AD";

const Post = () => (
  <div className={styles.post}>
    <div className={styles.postHead}>
      <i />
      <s />
    </div>
    <div className={styles.line} />
    <div className={styles.img} />
  </div>
);

// Anuncio dentro del feed, en miniatura
const FeedAd = ({ ad }) => (
  <div className={`${styles.slot} ${styles.on}`}>
    <div className={styles.feedAd}>
      <div className={styles.adHead}>
        <span className={styles.av}>{initials(ad.advertiser)}</span>
        <div>
          <b>{ad.advertiser || "Anunciante"}</b>
          <small>Publicidad</small>
        </div>
      </div>
      <p>{ad.body || "Texto de la publicación"}</p>
      <div className={styles.adImg}>{ad.imageUrl ? <img src={ad.imageUrl} alt="" /> : "Imagen"}</div>
      <div className={styles.adFoot}>
        <b>{ad.title || "Título"}</b>
        <span>{ad.ctaText || "Ver más"}</span>
      </div>
    </div>
  </div>
);

// Anuncio de columna, en miniatura
const SideAd = ({ ad, tall }) => (
  <div className={`${styles.slot} ${styles.on} ${tall ? styles.tall : styles.square}`}>
    <div className={styles.sideAd}>
      <small>Publicidad</small>
      <div className={styles.sideImg}>{ad.imageUrl ? <img src={ad.imageUrl} alt="" /> : "Imagen"}</div>
    </div>
  </div>
);

const Empty = ({ label, onClick, className = "", locked }) => (
  <button type="button" className={`${styles.slot} ${className}`} onClick={onClick} disabled={locked}>
    {!locked && "＋ "}
    {label}
  </button>
);

// Vista de la página de inicio en miniatura: se toca un espacio para elegirlo.
export default function PagePicker({ device = "desktop", placement, ad, onPick, feedEvery = 5, locked = false }) {
  const pick = (k) => () => !locked && onPick?.(k);
  const mobile = device === "mobile";
  const feedSlotLabel = `Feed · cada ${feedEvery} publicaciones`;

  const feed = (
    <div className={styles.feed}>
      <div className={styles.compose} />
      <Post />
      <Post />
      {placement === "feed" ? <FeedAd ad={ad} /> : <Empty label={feedSlotLabel} onClick={pick("feed")} className={styles.thin} locked={locked} />}
      <Post />
    </div>
  );

  return (
    <>
      <div className={`${styles.page} ${mobile ? styles.mobile : ""}`}>
        <div className={styles.nav}>
          <b>hive</b>
          <i />
          <em>
            <u />
            <u />
            <u />
          </em>
        </div>
        {mobile ? (
          <div className={styles.mobileBody}>{feed}</div>
        ) : (
          <div className={styles.cols}>
            <div>
              <div className={styles.profile} />
              {placement === "left" ? (
                <SideAd ad={ad} tall />
              ) : (
                <Empty label="Banner largo izquierda" onClick={pick("left")} className={styles.tall} locked={locked} />
              )}
            </div>
            {feed}
            <div>
              {placement === "right_top" ? (
                <SideAd ad={ad} />
              ) : (
                <Empty label="Cuadrado derecha arriba" onClick={pick("right_top")} className={styles.square} locked={locked} />
              )}
              {placement === "right_bottom" ? (
                <SideAd ad={ad} />
              ) : (
                <Empty label="Cuadrado derecha abajo" onClick={pick("right_bottom")} className={styles.square} locked={locked} />
              )}
              <div className={styles.foot}>hive © 2026</div>
            </div>
          </div>
        )}
      </div>
      <div className={styles.legend}>
        <span className={styles.lgFree}>Espacio disponible</span>
        <span className={styles.lgOn}>Donde va tu anuncio</span>
        {mobile && placement !== "feed" && <span>En el celular solo se muestra el feed: las columnas no aparecen.</span>}
      </div>
    </>
  );
}
