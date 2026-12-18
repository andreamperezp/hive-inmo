import styles from "./filters.module.scss";
import FiltersIcon from "@/assets/filters.svg?react";
import { useFilters } from "@/contexts/FiltersContext";

const FiltersTrigger = ({ routeKey, disabled, className }) => {
  const { open, hasForKey, isActiveForKey, registryVersion } = useFilters();
  const isDisabled = disabled || !hasForKey(routeKey);
  const isActive = isActiveForKey(routeKey);

  return (
    <button
      type="button"
      className={`${styles.trigger} ${className || ""}`}
      onClick={() => open(routeKey)}
      disabled={isDisabled}
      aria-label="Abrir filtros"
      data-rv={registryVersion}
    >
      <FiltersIcon className={isActive ? styles.active : ""} aria-hidden="true" />
    </button>
  );
};

export default FiltersTrigger;


