"use client";
import { useRouter } from "next/navigation";
import styles from "./SectionError.module.scss";

/**
 * Error dentro de una sola sección: el resto de la página sigue funcionando.
 */
export default function SectionError({
  title = "No pudimos cargar esta sección",
  description = "El resto de hive funciona normal. Probá de nuevo en un rato.",
  onRetry,
}) {
  const router = useRouter();
  return (
    <div className={styles.box} role="alert">
      <span className={styles.icon} aria-hidden="true">!</span>
      <div className={styles.text}>
        <strong>{title}</strong>
        <span>{description}</span>
      </div>
      <button type="button" className={styles.retry} onClick={onRetry || (() => router.refresh())}>
        Reintentar
      </button>
    </div>
  );
}
