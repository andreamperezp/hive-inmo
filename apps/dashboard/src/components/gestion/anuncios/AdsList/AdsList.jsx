"use client";
import styles from "./AdsList.module.scss";

const resolveSize = (value, fallback) => {
  const target = value ?? fallback;
  if (typeof target === "number") {
    return `${target}px`;
  }
  return target;
};

/**
 * @param {{
 *   ads?: Array<{
 *     image: string;
 *     alt?: string;
 *     href?: string;
 *     width?: number | string;
 *     height?: number | string;
 *   }>;
 *   width?: string | number;
 *   height?: string | number;
 *   className?: string;
 * }} props
 */
const AdsList = ({
  ads: propAds = [],
  width = "100%",
  height = "auto",
  className,
}) => {
  const normalizeAd = (ad) => {
    if (!ad) {
      return null;
    }
    const image = ad.asset_url || ad.image;
    if (!image) {
      return null;
    }
    return {
      image,
      alt: ad.package_title || ad.alt || "Anuncio",
      href: ad.click_url || ad.href || "#",
      width: ad.width,
      height: ad.height,
    };
  };

  const normalizeList = (list = []) =>
    list.map((ad) => normalizeAd(ad)).filter(Boolean);

  const ads = normalizeList(propAds);

  return (
    <div className={`${styles.sidebar} ${className || ""}`}>
      <div className={styles.adsSection}>
        {ads
          .filter((ad) => ad && ad.image)
          .map((ad, index) => {
            const containerWidth = resolveSize(ad.width, width);
            const containerHeight = resolveSize(ad.height, height);

            let aspectRatio = null;
            const adWidth = typeof ad.width === "number" ? ad.width : null;
            const adHeight = typeof ad.height === "number" ? ad.height : null;

            if (adWidth && adHeight && adHeight > 0) {
              const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
              const divisor = gcd(adWidth, adHeight);
              aspectRatio = `${adWidth / divisor}/${adHeight / divisor}`;
            } else if (adHeight && typeof adHeight === "number") {
              if (adHeight === 124) {
                aspectRatio = "150/31";
              } else if (adHeight === 160) {
                aspectRatio = "15/4";
              } else {
                const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
                const divisor = gcd(600, adHeight);
                aspectRatio = `${600 / divisor}/${adHeight / divisor}`;
              }
            } else if (
              containerHeight === "auto" ||
              containerHeight === height
            ) {
              aspectRatio = "15/4";
            }

            const hasDefinedHeight =
              containerHeight !== "auto" && containerHeight !== height;

            const propWidthNum = typeof width === "number" ? width : null;
            const adWidthNum = typeof ad.width === "number" ? ad.width : null;
            const effectiveWidth = adWidthNum ?? propWidthNum;
            const isFixedLargeWidth = effectiveWidth && effectiveWidth >= 334;

            let finalAspectRatio = aspectRatio;
            if (adWidthNum === 600 && adHeight === 119) {
              finalAspectRatio = "600/119";
            } else if (!finalAspectRatio && adWidthNum && adHeight) {
              const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
              const divisor = gcd(adWidthNum, adHeight);
              finalAspectRatio = `${adWidthNum / divisor}/${adHeight / divisor}`;
            }

            const containerStyle = isFixedLargeWidth
              ? {
                  width: "100%",
                  maxWidth: containerWidth,
                  aspectRatio: finalAspectRatio || "600/119",
                }
              : {
                  width: containerWidth,
                  height:
                    hasDefinedHeight && !finalAspectRatio
                      ? containerHeight
                      : undefined,
                  aspectRatio:
                    finalAspectRatio || (hasDefinedHeight ? undefined : "15/4"),
                };

            return (
              <a
                href={ad.href || "#"}
                key={index}
                className={styles.adCard}
                target="_blank"
                rel="noopener noreferrer"
              >
                <div className={styles.imageContainer} style={containerStyle}>
                  <div className={styles.adTag}>Anuncio</div>
                  <img
                    src={ad.image}
                    alt={ad.alt || "Anuncio"}
                    className={styles.adImage}
                    style={{ objectFit: "cover" }}
                  />
                </div>
              </a>
            );
          })}
      </div>
    </div>
  );
};

export default AdsList;


