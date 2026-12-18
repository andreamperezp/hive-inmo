import { useEffect } from "react";
import styles from "./filters.module.scss";
import { useFilters } from "@/contexts/FiltersContext";

const FiltersSheet = () => {
  const { isOpen, close, getRenderer } = useFilters();
  const Renderer = getRenderer();

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    if (isOpen) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, close]);

  if (!isOpen) return null;

  return (
    <div className={styles.sheetBackdrop} onClick={close}>
      <aside className={styles.sheet} onClick={(e) => e.stopPropagation()}>
        <header className={styles.sheetHeader}>
          <h3 className={styles.sheetTitle}>Filtros</h3>
          <button type="button" className={styles.closeBtn} onClick={close} aria-label="Cerrar filtros">×</button>
        </header>
        <div className={styles.sheetContent}>
          {Renderer ? <Renderer onClose={close} /> : <p>No hay filtros para esta página.</p>}
        </div>
      </aside>
    </div>
  );
};

export default FiltersSheet;


