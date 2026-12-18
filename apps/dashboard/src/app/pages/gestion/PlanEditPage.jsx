"use client";
import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "@/utils/api";
import styles from "@/styles/pages/PlanEditPage.module.scss";
import PlanEditForm from "@/components/gestion/planes-pagos/PlanEditForm/PlanEditForm";
import PlansGrid from "@/components/gestion/planes-pagos/planes/PlansGrid/PlansGrid";
import { PageSkeleton } from "@/components/ui";
import { PLAN_OPTIONS } from "@/components/gestion/planes-pagos/planes/planOptions";
import { useToast } from "@/contexts/ToastContext";

const normalizePlanForGrid = (plan) => {
  const keyMap = {
    free: "gratuito",
    basic: "socio",
    full: "partner",
    gratuito: "gratuito",
    socio: "socio",
    partner: "partner",
  };

  const normalizedKey = keyMap[plan.key?.toLowerCase()] || "gratuito";
  const priceNum = parseFloat(plan.price) || 0;
  const beforePriceNum = parseFloat(plan.beforePrice ?? plan.previousPrice);

  // Get features from planOptions based on the normalized key
  const planOption = PLAN_OPTIONS.find((p) => p.key === normalizedKey);
  const staticFeatures =
    planOption?.features || PLAN_OPTIONS[0]?.features || [];

  return {
    id: plan.id,
    key: normalizedKey,
    title: plan.name || "",
    price: `$${priceNum.toLocaleString("es-AR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`,
    beforePrice:
      !Number.isNaN(beforePriceNum) && beforePriceNum !== null
        ? `$${beforePriceNum.toLocaleString("es-AR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`
        : null,
    // Use static features with their fixed included values
    features: staticFeatures.map((f) => ({
      name: f.name,
      included: !!f.included,
    })),
  };
};

/**
 * Create plan options for grid, ensuring "partner" (full) is in the middle
 * Order: gratuito (left), partner/full (middle), socio/basic (right)
 */
const createPlanOptions = (plans) => {
  const normalized = plans.map((plan) => normalizePlanForGrid(plan));

  // Order strictly following PLAN_OPTIONS
  const orderedPlans = PLAN_OPTIONS.map((opt) =>
    normalized.find((plan) => plan.key === opt.key)
  ).filter(Boolean);

  // Append any unexpected plans preserving order from backend
  normalized.forEach((plan) => {
    if (!PLAN_OPTIONS.some((opt) => opt.key === plan.key)) {
      orderedPlans.push(plan);
    }
  });

  return orderedPlans;
};

const PlanEditPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();
  const [plans, setPlans] = useState([]);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => {
    fetchPlans();
  }, []);

  useEffect(() => {
    if (plans.length > 0 && id) {
      const plan = plans.find((p) => String(p.id) === String(id));
      if (plan) {
        setSelectedPlan(plan);
        setError(null);
      } else {
        setError("Plan no encontrado");
      }
    }
  }, [plans, id]);

  const handlePlanClick = (planId) => {
    navigate(`/gestion/planes/${planId}`);
  };

  const fetchPlans = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get("/plans");
      const incomingPlans = response?.data || [];
      setPlans(incomingPlans);
    } catch (err) {
      console.error("Error fetching plans:", err);
      setError("Error al cargar los planes");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (planData) => {
    if (!selectedPlan) return;

    setSaving(true);
    try {
      await api.patch(`/admin/plans/${selectedPlan.id}`, planData);
      // Refresh plans after save
      await fetchPlans();
      showSuccess("Plan actualizado correctamente");
    } catch (err) {
      console.error("Error saving plan:", err);
      showError("Error al guardar los cambios");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <PageSkeleton variant="usuarios" />;
  }

  if (error && !selectedPlan) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>{error}</div>
      </div>
    );
  }

  const planOptions = createPlanOptions(plans);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerTop}>
          <h2 className={styles.title}>
            EDITAR PLANES - {selectedPlan?.name?.toUpperCase() || ""}
          </h2>
        </div>
      </div>

      <div className={styles.content}>
        <div className={styles.leftColumn}>
          {selectedPlan && (
            <PlanEditForm
              plan={selectedPlan}
              onSave={handleSave}
              saving={saving}
            />
          )}
        </div>

        <div className={styles.rightColumn}>
          <PlansGrid
            plans={planOptions}
            hideActions
            onPlanClick={handlePlanClick}
            selectedPlanId={selectedPlan?.id}
          />
        </div>
      </div>
    </div>
  );
};

export default PlanEditPage;
