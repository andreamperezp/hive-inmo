"use client"

import { useState, useRef, useEffect, useId } from "react"
import styles from "./Select.module.scss"

export default function Select({
  label,
  value,
  onChange,
  options,
  placeholder = "Seleccionar",
  error,
  className,
  disabled = false,
  truncate = false,
  variant,
  style,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const [dropdownPosition, setDropdownPosition] = useState('down')
  const selectRef = useRef(null)
  const selectId = useId()

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (selectRef.current && !selectRef.current.contains(event.target)) {
        setIsOpen(false)
        setIsFocused(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const handleToggle = () => {
    if (!disabled) {
      const newIsOpen = !isOpen
      setIsOpen(newIsOpen)
      setIsFocused(newIsOpen)
      
      if (newIsOpen) {
        // Check if dropdown should open upward
        const rect = selectRef.current.getBoundingClientRect()
        const viewportHeight = window.innerHeight
        const dropdownHeight = 200 // max-height from CSS
        const spaceBelow = viewportHeight - rect.bottom
        const spaceAbove = rect.top
        
        if (spaceBelow < dropdownHeight && spaceAbove > spaceBelow) {
          setDropdownPosition('up')
        } else {
          setDropdownPosition('down')
        }
      }
    }
  }

  const handleOptionSelect = (optionValue) => {
    onChange(optionValue)
    setIsOpen(false)
    setIsFocused(false)
  }

  const selectedOption = options.find((option) => option.value === value)
  const displayValue = selectedOption ? selectedOption.label : placeholder

  const getSelectClasses = () => {
    const classes = [styles.select]
    if (error) classes.push(styles["select--error"])
    if (isFocused || isOpen) classes.push(styles["select--focused"])
    if (disabled) classes.push(styles["select--disabled"])
    if (!truncate) classes.push(styles["select--wrap"]) // allow auto height when not truncating
    if (variant) classes.push(styles[`select--${variant}`])
    if (className) classes.push(className)
    return classes.join(" ")
  }

  return (
    <div className={styles.selectWrapper}>
      {label && (
        <label htmlFor={selectId} className={styles.label}>
          {label}
        </label>
      )}
      <div className={styles.selectContainer} ref={selectRef}>
        <div
          id={selectId}
          className={getSelectClasses()}
          style={style}
          onClick={handleToggle}
          role="combobox"
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          tabIndex={disabled ? -1 : 0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              handleToggle()
            }
          }}
        >
          <span className={`${styles.selectValue} ${!selectedOption ? styles.placeholder : ""} ${selectedOption ? styles.selected : ""} ${truncate ? styles.truncate : styles.wrap}`}>{displayValue}</span>
          <svg
            className={`${styles.selectArrow} ${isOpen ? styles["selectArrow--open"] : ""}`}
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="6,9 12,15 18,9" />
          </svg>
        </div>

        {isOpen && (
          <div className={`${styles.selectDropdown} ${dropdownPosition === 'up' ? styles.selectDropdownUp : ''}`} role="listbox">
            {options.map((option) => (
              <div
                key={option.value}
                className={`${styles.selectOption} ${option.value === value ? styles["selectOption--selected"] : ""} ${truncate ? styles.truncate : styles.wrap}`}
                onClick={() => handleOptionSelect(option.value)}
                role="option"
                aria-selected={option.value === value}
              >
                {option.label}
              </div>
            ))}
          </div>
        )}
      </div>
      {error && <span className={styles.error}>{error}</span>}
    </div>
  )
}
