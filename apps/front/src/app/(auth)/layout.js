import { FooterAuth } from "@/components";
import styles from "@/styles/pages/crear-cuenta.module.scss";
import Image from "next/image";
const LogoIcon = "/images/brand/hive-horiz-negativo.svg";

export default function CrearCuentaLayout({ children }) {
  return (
    <div className={styles.pageContainer}>
      <main className={styles.main}>
        <div className={styles.logo}>
          <Image
            src={LogoIcon}
            alt="hive"
            width={220}
            height={80}
            priority
            fetchPriority="high"
          />
        </div>
        {children}
      </main>
      <FooterAuth />
    </div>
  );
}
