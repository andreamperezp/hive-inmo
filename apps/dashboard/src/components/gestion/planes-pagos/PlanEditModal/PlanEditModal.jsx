"use client";
import React, { useState, useEffect } from "react";
import { Modal, Button } from "@/components/ui";
import { useToast } from "@/contexts/ToastContext";
import PlanCard from "@/components/gestion/planes-pagos/planes/PlanCard/PlanCard";
import { PLAN_OPTIONS } from "@/components/gestion/planes-pagos/planes/planOptions";
import styles from "./PlanEditModal.module.scss";

// Usamos los keys normalizados que maneja el backend: free, basic, full
const FALLBACK_PLAN = "free";
const PLAN_ORDER = ["free", "basic", "full"];

// Normaliza cualquier valor de key/type a uno de los esperados por el backend
const normalizePlanKey = (key) => {
  if (!key) return FALLBACK_PLAN;
  const k = String(key).toLowerCase();
  if (["gratuito", "free"].includes(k)) return "free";
  if (["socio", "basic", "basico", "básico"].includes(k)) return "basic";
  if (["partner", "full", "premium"].includes(k)) return "full";
  return k;
};

// Construye las opciones que usa el modal combinando:
// - Features/precios estáticos de PLAN_OPTIONS
// - Nombres (title) y precios que vienen del backend vía prop `plans`
const buildPlanOptions = (plansFromBackend) => {
  // Base estático: mapeamos el key normalizado contra PLAN_OPTIONS.apiValue
  const baseOptions = PLAN_ORDER.map((normalizedKey) => {
    const staticPlan =
      PLAN_OPTIONS.find((p) => p.apiValue === normalizedKey) || PLAN_OPTIONS[0];

    return {
      key: normalizedKey, // siempre usamos el key normalizado acá
      title: staticPlan.title,
      price: staticPlan.price,
      beforePrice: staticPlan.beforePrice,
      features: staticPlan.features,
      apiValue: staticPlan.apiValue || normalizedKey,
    };
  });

  if (!plansFromBackend || plansFromBackend.length === 0) {
    return baseOptions;
  }

  // Creamos mapas por key normalizado -> nombre y precios del backend
  const { nameByKey, pricingByKey } = plansFromBackend.reduce(
    (acc, plan) => {
      const rawKey = plan.key || plan.type || plan.planType;
      const normalizedKey = normalizePlanKey(rawKey);

      if (
        !acc.nameByKey[normalizedKey] &&
        (plan.name || plan.title || plan.label)
      ) {
        acc.nameByKey[normalizedKey] = plan.name || plan.title || plan.label;
      }

      const priceNum = parseFloat(plan.price);
      const beforePriceNum = parseFloat(plan.beforePrice ?? plan.previousPrice);

      const hasPrice = !Number.isNaN(priceNum) && priceNum !== null;
      const hasBeforePrice =
        !Number.isNaN(beforePriceNum) && beforePriceNum !== null;

      if (hasPrice || hasBeforePrice) {
        acc.pricingByKey[normalizedKey] = {
          price: hasPrice
            ? `$${priceNum.toLocaleString("es-AR", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}`
            : undefined,
          beforePrice: hasBeforePrice
            ? `$${beforePriceNum.toLocaleString("es-AR", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}`
            : undefined,
        };
      }

      return acc;
    },
    { nameByKey: {}, pricingByKey: {} }
  );

  // Sobrescribimos title y precios estáticos con los valores del backend cuando existan
  return baseOptions.map((option) => {
    const pricing = pricingByKey[option.key] || {};
    return {
      ...option,
      title: nameByKey[option.key] || option.title,
      price: pricing.price || option.price,
      beforePrice:
        typeof pricing.beforePrice === "string"
          ? pricing.beforePrice
          : option.beforePrice,
    };
  });
};

const PlanEditModal = ({ isOpen, onClose, user, onSave, plans }) => {
  const { showSuccess } = useToast();
  const [selectedPlan, setSelectedPlan] = useState(FALLBACK_PLAN);
  const [saving, setSaving] = useState(false);
  const orderedPlanOptions = buildPlanOptions(plans);

  useEffect(() => {
    if (isOpen && user) {
      setSelectedPlan(
        normalizePlanKey(user.planInfo?.planType) || FALLBACK_PLAN
      );
    }
  }, [isOpen, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!onSave || !user) return;

    // Usamos el key normalizado para encontrar el plan estático por apiValue
    const currentPlan =
      PLAN_OPTIONS.find((plan) => plan.apiValue === selectedPlan) ||
      PLAN_OPTIONS[0];

    try {
      setSaving(true);
      await onSave({
        userId: user.id,
        planType: currentPlan.key,
        planActual: currentPlan.apiValue || currentPlan.key,
      });
      showSuccess("Plan actualizado correctamente");
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    setSelectedPlan(FALLBACK_PLAN);
    onClose();
  };

  if (!user) return null;

  const isCurrentPlanSelected =
    normalizePlanKey(selectedPlan) ===
    (normalizePlanKey(user.planInfo?.planType) || FALLBACK_PLAN);

  const getActiveTabClass = (planKey) => {
    if (selectedPlan !== planKey) return "";

    switch (planKey) {
      case "free":
        return styles.tabButtonActiveFree;
      case "basic":
        return styles.tabButtonActiveSocio;
      case "full":
        return styles.tabButtonActivePartner;
      default:
        return "";
    }
  };

  const renderPlanCard = (plan) => {
    const cardProps = {
      title: plan.title,
      price: plan.price,
      features: plan.features,
      onSubscribe: () => setSelectedPlan(plan.key),
      selected: true,
      actionLabel: "Seleccionar",
      hideAction: true,
    };

    return <PlanCard {...cardProps} />;
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      closeOnOverlayClick
      showCloseButton
      size="medium"
    >
      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.header}>
          <h2 className={styles.title}>Cambiar plan</h2>
          <p className={styles.subtitle}>
            A continuación podrás cambiar el plan de suscripción del usuario
            seleccionado.
          </p>
        </div>
        <div className={styles.tabsHeader}>
          <span className={styles.tabsLabel}>Seleccionar nuevo plan</span>
          <div className={styles.tabs}>
            {orderedPlanOptions.map((plan) => (
              <button
                key={plan.key}
                type="button"
                className={`${styles.tabButton} ${getActiveTabClass(plan.key)}`}
                onClick={() => setSelectedPlan(plan.key)}
                aria-pressed={selectedPlan === plan.key}
              >
                {plan.title}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.cards}>
          {renderPlanCard(
            orderedPlanOptions.find((plan) => plan.key === selectedPlan) ||
              orderedPlanOptions[0]
          )}
        </div>

        <div className={styles.actions}>
          <Button type="button" variant="ghost" onClick={handleClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={saving || isCurrentPlanSelected}
          >
            {isCurrentPlanSelected ? "Plan actual" : "Confirmar"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default PlanEditModal;
