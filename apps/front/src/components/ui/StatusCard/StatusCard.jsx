"use client";
import styles from "./StatusCard.module.scss";

/**
 * Tarjeta tranquila para errores y páginas no encontradas.
 * Aparece subiendo apenas y las barras del isotipo se mecen despacio.
 */
export default function StatusCard({ title, description, children }) {
  return (
    <section className={styles.card} role="alert" aria-live="polite">
      <div className={styles.mark} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
      <h1 className={styles.title}>{title}</h1>
      {description && <p className={styles.description}>{description}</p>}
      {children && <div className={styles.actions}>{children}</div>}
    </section>
  );
}
