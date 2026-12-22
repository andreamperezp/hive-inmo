import styles from './Footer.module.scss';
import BrandLogo from '@/assets/logo.svg';

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className={styles.footer}>
      <div className={styles.mainLogo}>
        <BrandLogo className={styles.brandIcon} />
      </div>
      <div className={styles.copyright}>
        <p>hive © {year}</p>
        <p>Todos los derechos reservados</p>
      </div>
    </footer>
  );
}
