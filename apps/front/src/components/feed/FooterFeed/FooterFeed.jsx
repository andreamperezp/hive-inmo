import styles from './Footer.module.scss';

export default function FooterFeed() {
  const year = new Date().getFullYear();
  return (
    <footer className={styles.footer}>
      <div className={styles.copyright}>
        <p>hive © {year}</p>
        <p>Todos los derechos reservados</p>
      </div>
    </footer>
  );
}
