import React from 'react';
import styles from './FilterOptionList.module.scss';

/**
 * Reusable two-option filter selector with colored dots and dismiss (x) when active.
 * - options: [{ id: string, label: string, color: string }]
 * - value: id | null
 * - onChange: (id|null) => void
 */
const FilterOptionList = ({
  title,
  options = [],
  value = null,
  onChange,
  className,
}) => {
  const handleSelect = (id) => {
    if (value === id) return; // no-op
    if (onChange) onChange(id);
  };

  const clear = (e) => {
    e.stopPropagation();
    if (onChange) onChange(null);
  };

  return (
    <div className={`${styles.wrapper} ${className || ''}`}>
      {title ? <div className={styles.title}>{title}</div> : null}
      <div className={styles.list}>
        {options.map((opt) => {
          const active = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              className={active ? styles.itemActive : styles.item}
              onClick={() => handleSelect(opt.id)}
            >
              <span className={styles.left}>
                <span className={styles.dot} style={{ backgroundColor: opt.color }} />
                <span className={styles.label}>{opt.label}</span>
              </span>
              {active ? (
                <span className={styles.clear} onClick={clear} aria-label="clear" role="button">
                  ×
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default FilterOptionList;


