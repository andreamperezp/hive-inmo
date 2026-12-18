"use client";
import React, { useState, useEffect } from "react";
import { Input } from "@/components/ui";
import { getPricingPositions, updatePositionPrice } from "@/services/pricing";
import api from "@/utils/api";
import styles from "./PriceEditCard.module.scss";
import EditIcon from "@/assets/edit-pencil.svg?react";
import CheckIcon from "@/assets/check-circle.svg?react";
import CloseIcon from "@/assets/close-circle.svg?react";

/**
 * @param {{ adminId?: string }} props
 */
export default function PriceEditCard({ adminId: externalAdminId }) {
  const MAX_BASE_PRICE = 1000;
  const [prices, setPrices] = useState([]);
  const [editingIndex, setEditingIndex] = useState(null); // No field is editable by default
  const [editingValues, setEditingValues] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [adminId, setAdminId] = useState(externalAdminId);
  const [error, setError] = useState(null);

  // Get adminId if not provided
  useEffect(() => {
    if (!adminId) {
      api
        .get("/profile/me")
        .then((response) => {
          const profile = response.data;
          if (profile?.id) {
            setAdminId(profile.id);
          }
        })
        .catch((err) => {
          console.error("Error fetching profile:", err);
          setError("Error al obtener el perfil");
        });
    }
  }, [adminId]);

  // Fetch prices on mount
  useEffect(() => {
    if (adminId) {
      fetchPrices();
    }
  }, [adminId]);

  const fetchPrices = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getPricingPositions();
      if (response?.prices) {
        setPrices(response.prices);
        // Initialize editing values with current prices
        const initialValues = {};
        response.prices.forEach((price, index) => {
          if (
            price.pricePerMinute !== null &&
            price.pricePerMinute !== undefined
          ) {
            // Format with comma as decimal separator for consistency
            initialValues[index] = price.pricePerMinute
              .toFixed(2)
              .replace(".", ",");
          } else {
            initialValues[index] = "";
          }
        });
        setEditingValues(initialValues);
      }
    } catch (err) {
      console.error("Error fetching prices:", err);
      setError("Error al cargar los precios");
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value) => {
    if (value === null || value === undefined || value === "") return "";
    const numValue = typeof value === "string" ? parseFloat(value) : value;
    if (isNaN(numValue)) return "";
    return new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: "ARS",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numValue);
  };

  const parseCurrency = (value) => {
    if (!value) return null;
    // Remove currency symbols, spaces, and dots (thousand separators)
    const cleaned = value
      .replace(/[$\s]/g, "")
      .replace(/\./g, "")
      .replace(",", ".");
    const parsed = parseFloat(cleaned);
    return isNaN(parsed) ? null : parsed;
  };

  const handleEdit = (index) => {
    setEditingIndex(index);
    // Set initial editing value with consistent formatting
    const currentPrice = prices[index]?.pricePerMinute;
    setEditingValues((prev) => ({
      ...prev,
      [index]:
        currentPrice !== null && currentPrice !== undefined
          ? currentPrice.toFixed(2).replace(".", ",")
          : "",
    }));
  };

  const handleInputChange = (index, value) => {
    // Allow only numbers, comma, and dot
    let cleaned = value.replace(/[^0-9.,]/g, "");

    // Normalize decimal separator to comma for display consistency
    // Allow both comma and dot as input, but always display with comma
    const parts = cleaned.split(/[.,]/);
    if (parts.length > 2) {
      // Multiple separators, keep only the last one
      cleaned = parts.slice(0, -1).join("") + "," + parts[parts.length - 1];
    } else if (parts.length === 2) {
      // One separator, ensure it's comma
      cleaned = parts[0] + "," + parts[1];
    }

    setEditingValues((prev) => ({
      ...prev,
      [index]: cleaned,
    }));
  };

  const handleSave = async (index) => {
    const price = prices[index];
    if (!price || !adminId) return;

    const inputValue = editingValues[index] || "";
    const parsedValue = parseCurrency(inputValue);

    if (parsedValue === null || parsedValue <= 0) {
      setError("Por favor ingrese un precio válido");
      return;
    }

    if (parsedValue > MAX_BASE_PRICE) {
      setError(`El precio no puede superar $${MAX_BASE_PRICE} por minuto`);
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await updatePositionPrice({
        adminId,
        positionId: price.position,
        basePrice: parsedValue,
      });

      // Update local state
      setPrices((prev) =>
        prev.map((p, i) =>
          i === index ? { ...p, pricePerMinute: parsedValue } : p
        )
      );
      setEditingValues((prev) => ({
        ...prev,
        [index]: parsedValue.toFixed(2).replace(".", ","),
      }));
      setEditingIndex(null);
    } catch (err) {
      console.error("Error saving price:", err);
      setError("No se pudo guardar el precio. Intenta de nuevo.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = (index) => {
    // Reset to original value with consistent formatting
    const originalPrice = prices[index]?.pricePerMinute;
    setEditingValues((prev) => ({
      ...prev,
      [index]:
        originalPrice !== null && originalPrice !== undefined
          ? originalPrice.toFixed(2).replace(".", ",")
          : "",
    }));
    setEditingIndex(null);
    setError(null);
  };

  const handleBlur = () => {
    // Don't auto-save, user must click check button
  };

  if (loading) {
    return (
      <div className={styles.loading}>
        <span>Cargando...</span>
      </div>
    );
  }

  const content = (
    <>
      {error && <div className={styles.error}>{error}</div>}
      <h3 className={styles.title}>Editar precios</h3>
      <div className={styles.pricesGrid}>
        {prices.map((price, index) => {
          const isEditing = editingIndex === index;
          const displayValue = isEditing
            ? editingValues[index] || ""
            : formatCurrency(price.pricePerMinute);

          return (
            <div key={price.position} className={styles.priceItem}>
              <label className={styles.label}>
                Precio Por Minuto Anuncio N°{price.position}
              </label>
              <div className={styles.inputWrapper}>
                <Input
                  type="text"
                  value={displayValue}
                  onChange={(e) => {
                    if (isEditing) {
                      handleInputChange(index, e.target.value);
                    }
                  }}
                  onBlur={() => handleBlur(index)}
                  onKeyDown={(e) => {
                    if (isEditing) {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleSave(index);
                      } else if (e.key === "Escape") {
                        handleCancel(index);
                      }
                    }
                  }}
                  disabled={!isEditing || saving}
                  className={`${styles.input} ${
                    isEditing ? styles.inputEditing : styles.inputReadOnly
                  }`}
                  placeholder="$0"
                  rounded="small"
                />
                {isEditing ? (
                  <div className={styles.actionButtons}>
                    <button
                      className={styles.confirmButton}
                      onClick={() => handleSave(index)}
                      type="button"
                      aria-label="Confirmar precio"
                      disabled={saving}
                    >
                      <CheckIcon width={16} height={16} />
                    </button>
                    <button
                      className={styles.cancelButton}
                      onClick={() => handleCancel(index)}
                      type="button"
                      aria-label="Cancelar edición"
                      disabled={saving}
                    >
                      <CloseIcon width={16} height={16} />
                    </button>
                  </div>
                ) : (
                  <button
                    className={styles.editButton}
                    onClick={() => handleEdit(index)}
                    type="button"
                    aria-label="Editar precio"
                    disabled={saving}
                  >
                    <EditIcon width={16} height={16} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );

  return (
    <div className={styles.container}>
      <div className={styles.mobileCard}>{content}</div>
      <div className={styles.desktopView}>{content}</div>
    </div>
  );
}
