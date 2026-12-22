"use client";
import useAccountStatus from "@/hooks/useAccountStatus";
import styles from "./PendingReviewBanner.module.scss";

/** Aviso fijo para cuentas que el equipo todavía no aprobó */
export default function PendingReviewBanner() {
  const { isPending } = useAccountStatus();
  if (!isPending) return null;
  return (
    <div className={styles.wrap}>
      <div className={styles.banner} role="status">
        <span className={styles.icon} aria-hidden="true">!</span>
        <div>
          <strong className={styles.title}>Tu cuenta está en revisión</strong>
          <p className={styles.text}>
            Podés recorrer hive. Vas a poder publicar, comentar, escribir y
            sumar contactos cuando el equipo la apruebe (suele tardar menos de
            48 h).
          </p>
        </div>
      </div>
    </div>
  );
}
