import styles from './Footer.module.scss';

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className={styles.footer}>
      <div className={styles.copyright}>
        <p className={styles.copyrightText}>
          hive © {year}. Todos los derechos reservados.
        </p>
      </div>
    </footer>
  );
}
