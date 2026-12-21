import { FooterAuth } from "@/components";
import styles from "@/styles/pages/crear-cuenta.module.scss";
import Image from "next/image";
import Link from "next/link";
const LogoIcon = "/images/brand/hive-horiz-negativo.svg";

export default function CrearCuentaLayout({ children }) {
  return (
    <div className={styles.pageContainer}>
      <main className={styles.main}>
        <Link href="/" aria-label="Ir a iniciar sesión" className={styles.logo}>
          <Image
            src={LogoIcon}
            alt="hive"
            width={220}
            height={80}
            priority
            fetchPriority="high"
          />
        </Link>
        {children}
      </main>
      <FooterAuth />
    </div>
  );
}
