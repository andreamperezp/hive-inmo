"use client";
import React from "react";
import styles from "./PremiumPlanCard.module.scss";
import { Button } from "@/components/ui";
import CheckIcon from "@/assets/check-planes-premium.svg?react";
import XIcon from "@/assets/close-planes.svg?react";

/**
 * @param {{
 *   title: string;
 *   price: string;
 *   features: Array<{ name: string; included: boolean }>;
 *   onSubscribe?: () => void;
 *   selected?: boolean;
 *   actionLabel?: string;
 *   hideAction?: boolean;
 *   showPopularBadge?: boolean;
 * }} props
 */
export default function PremiumPlanCard({
  title,
  price,
  features,
  onSubscribe,
  beforePrice,
  selected = false,
  actionLabel = "Suscribirme",
  hideAction = false,
  showPopularBadge = false,
}) {
  return (
    <article
      className={`${styles.card} ${selected ? styles.selected : ""}`}
      onClick={onSubscribe}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSubscribe?.();
        }
      }}
    >
      <div className={styles.cardHeader}>
        <div className={styles.titleContainer}>
          <h3 className={styles.title}>{title}</h3>
          {(showPopularBadge || title?.toLowerCase() === "full") && (
            <span className={styles.titleDescription}>Más Popular</span>
          )}
        </div>
        <div className={styles.priceRow}>
          <span className={styles.price}>{price}</span>
          <span className={styles.month}>/mes</span>
        </div>
        {beforePrice && (
          <span className={styles.beforePrice}>
            Antes <span className={styles.beforePriceValue}>{beforePrice}</span>
          </span>
        )}
      </div>
      <ul className={styles.features}>
        {features.map((feature, index) => (
          <li key={index} className={styles.feature}>
            <span className={styles.featureName}>{feature.name}</span>
            {feature.included ? (
              <CheckIcon className={styles.checkIcon} />
            ) : (
              <XIcon className={styles.xIcon} />
            )}
          </li>
        ))}
      </ul>
      {!hideAction && (
        <Button
          onClick={onSubscribe}
          className={styles.subscribeButton}
          variant={selected ? "secondary" : undefined}
        >
          {selected ? "Seleccionado" : actionLabel}
        </Button>
      )}
    </article>
  );
}
