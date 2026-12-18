"use client";
import React, { useState, useEffect } from "react";
import { Input, Button } from "@/components/ui";
import styles from "./PlanEditForm.module.scss";
import EditIcon from "@/assets/edit-pencil.svg?react";

/**
 * @param {{
 *   plan: {
 *     id: string | number;
 *     name: string;
 *     price: string | number;
 *     beforePrice?: string | number;
 *     key?: string;
 *   };
 *   onSave?: (planData: {
 *     name: string;
 *     price: number;
 *     previousPrice?: number;
 *   }) => void;
 *   saving?: boolean;
 * }} props
 */
export default function PlanEditForm({ plan, onSave, saving = false }) {
  const MAX_PRICE = 99999999;
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [previousPrice, setPreviousPrice] = useState("");
  const [hasChanges, setHasChanges] = useState(false);
  const [touched, setTouched] = useState({
    name: false,
    price: false,
    previousPrice: false,
  });

  const isFreePlan =
    plan?.key?.toLowerCase() === "free" ||
    plan?.key?.toLowerCase() === "gratuito" ||
    plan?.name?.toLowerCase() === "free" ||
    plan?.name?.toLowerCase() === "gratuito";

  const formatPriceForInput = (value) => {
    if (!value) return "";
    const numValue = typeof value === "string" ? parseFloat(value) : value;
    if (isNaN(numValue)) return "";
    return numValue.toString();
  };

  const parseNumber = (value) => {
    if (value === "" || value === null || value === undefined) return null;
    const num =
      typeof value === "string" ? parseFloat(value.replace(",", ".")) : value;
    return Number.isNaN(num) ? null : num;
  };

  useEffect(() => {
    if (plan) {
      setName(plan.name || "");
      setPrice(formatPriceForInput(plan.price));
      setPreviousPrice(
        formatPriceForInput(plan.beforePrice || plan.previousPrice)
      );
      setHasChanges(false);
      setTouched({
        name: false,
        price: false,
        previousPrice: false,
      });
    }
  }, [plan]);

  useEffect(() => {
    if (!plan) return;

    const initialName = plan.name || "";
    const initialPrice = formatPriceForInput(plan.price);
    const initialPreviousPrice = formatPriceForInput(
      plan.beforePrice || plan.previousPrice
    );

    const nameChanged = name !== initialName;
    const priceChanged = price !== initialPrice;
    const previousPriceChanged = previousPrice !== initialPreviousPrice;

    setHasChanges(nameChanged || priceChanged || previousPriceChanged);
  }, [name, price, previousPrice, plan]);

  const nameError = name.trim().length > 15 ? "Máximo 15 caracteres" : "";

  const priceValue = parseNumber(price);
  const previousPriceValue = parseNumber(previousPrice);

  const priceIsNumber = price === "" || priceValue !== null;
  const previousPriceIsNumber =
    previousPrice === "" || previousPriceValue !== null;

  const priceVsPreviousError =
    !isFreePlan &&
    priceValue !== null &&
    previousPriceValue !== null &&
    previousPrice !== "" &&
    priceValue > previousPriceValue
      ? "El precio actual no puede superar al anterior"
      : "";

  const priceMaxError =
    priceValue !== null && priceValue > MAX_PRICE
      ? `El precio máximo es ${MAX_PRICE}`
      : "";

  const previousPriceMaxError =
    previousPriceValue !== null && previousPriceValue > MAX_PRICE
      ? `El precio máximo es ${MAX_PRICE}`
      : "";

  const priceError = !priceIsNumber
    ? "Usa solo números"
    : priceMaxError || priceVsPreviousError;

  const previousPriceError = !previousPriceIsNumber
    ? "Usa solo números"
    : previousPriceMaxError || priceVsPreviousError;

  const hasErrors =
    Boolean(nameError) || Boolean(priceError) || Boolean(previousPriceError);

  const handleSave = () => {
    if (!onSave || !hasChanges || hasErrors) return;

    const planData = {
      name: name.trim(),
      price: parseFloat(price) || 0,
      previousPrice: previousPrice ? parseFloat(previousPrice) : undefined,
    };

    onSave(planData);
  };

  return (
    <div className={styles.container}>
      <div className={styles.section}>
        <label className={styles.label}>Nombre del plan</label>
        <Input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
          placeholder="Nombre del plan"
          maxLength={20}
          rounded="small"
          className={styles.input}
        />
        {touched.name && nameError && (
          <p className={styles.error}>{nameError}</p>
        )}
      </div>

      <div className={styles.section}>
        <label className={styles.label}>Precio</label>
        <Input
          type="text"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          onBlur={() => setTouched((prev) => ({ ...prev, price: true }))}
          placeholder="$0"
          rounded="small"
          className={styles.input}
          disabled={isFreePlan}
        />
        {touched.price && priceError && (
          <p className={styles.error}>{priceError}</p>
        )}
      </div>

      <div className={styles.section}>
        <label className={styles.label}>Precio anterior</label>
        <Input
          type="text"
          value={previousPrice}
          onChange={(e) => setPreviousPrice(e.target.value)}
          onBlur={() =>
            setTouched((prev) => ({ ...prev, previousPrice: true }))
          }
          placeholder="$0"
          rounded="small"
          className={styles.input}
          disabled={isFreePlan}
        />
        {touched.previousPrice && previousPriceError && (
          <p className={styles.error}>{previousPriceError}</p>
        )}
      </div>

      <div className={styles.actions}>
        <Button
          onClick={handleSave}
          disabled={!hasChanges || saving || hasErrors}
          style={{ width: "100%" }}
        >
          {saving ? "Guardando..." : "Guardar cambios"}
        </Button>
      </div>
    </div>
  );
}
