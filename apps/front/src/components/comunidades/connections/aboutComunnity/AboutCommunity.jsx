"use client";
import { usePathname } from "next/navigation";
import { useMemo, memo } from "react";
import styles from "./AboutCommunity.module.scss";

export const AboutComunity = memo(({ count }) => {
  const pathname = usePathname();
  
  const shouldShow = useMemo(() => {
    return pathname === "/comunidades" || 
           pathname === "/comunidades/buscar-comunidad" || 
           (pathname === "/comunidades/mis-comunidades" && count === 0);
  }, [pathname, count]);

  if (!shouldShow) {
    return null;
  }

  return (
    <div className={styles.container}>
      <p className={styles.title}>¿Qué son nuestras comunidades?</p>
      <p className={styles.description}>
        Son espacios para reunirte con colegas del sector inmobiliario por zona, rubro o interés:
        compartir novedades, resolver dudas y hacer contactos.
      </p>
      <p className={styles.description}>
        Podés sumarte a las que te interesen o crear la tuya si tu cuenta está verificada.
      </p>
    </div>
  );
});

AboutComunity.displayName = 'AboutComunity';