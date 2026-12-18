import React, { useState } from 'react';
import styles from './Dropdown.module.scss';

const ChevronIcon = ({ open }) => (
  <svg
    className={open ? styles.chevronOpen : styles.chevron}
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Dropdown = ({ title, defaultOpen = false, className, children, onToggle, isOpen, noBorder = false }) => {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);

  const open = typeof isOpen === 'boolean' ? isOpen : uncontrolledOpen;

  const handleToggle = () => {
    const next = !open;
    if (typeof isOpen === 'boolean') {
      if (onToggle) onToggle(next);
    } else {
      setUncontrolledOpen(next);
      if (onToggle) onToggle(next);
    }
  };

  const stopPropagation = (e) => {
    e.stopPropagation();
  };

  return (
    <section className={`${styles.dropdown} ${className || ''}`}>
      <button
        type="button"
        className={`${styles.header} ${noBorder ? styles.headerNoBorder : ''}`}
        onClick={handleToggle}
        aria-expanded={open}
      >
        <span className={styles.title}>{title}</span>
        <ChevronIcon open={open} />
      </button>
      <div
        className={open ? styles.contentOpen : styles.content}
        onMouseDown={stopPropagation}
        onClick={stopPropagation}
      >
        {children}
      </div>
    </section>
  );
};

export default Dropdown;


