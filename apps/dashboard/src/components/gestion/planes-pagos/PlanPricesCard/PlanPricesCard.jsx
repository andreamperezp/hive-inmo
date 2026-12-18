"use client";
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Input, Modal, Spinner } from "@/components/ui";
import { useToast } from "@/contexts/ToastContext";
import { api } from "@/utils/api";
import styles from "./PlanPricesCard.module.scss";
import EditIcon from "@/assets/edit-pencil.svg?react";
import PlanEditForm from "@/components/gestion/planes-pagos/PlanEditForm/PlanEditForm";

/**
 * Card to display subscription plans with navigation to edit page
 */
export default function PlanPricesCard() {
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const fetchPlans = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get("/plans");
      const incomingPlans = response?.data || [];
      setPlans(incomingPlans);
      return incomingPlans;
    } catch (err) {
      console.error("Error fetching plans:", err);
      setError("Error al cargar los planes");
      showError("Error al cargar los planes");
      return [];
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 965);
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const openModal = (plan) => {
    setSelectedPlan(plan);
    setModalOpen(true);
  };

  const handleEdit = (plan) => {
    if (isMobile) {
      openModal(plan);
      return;
    }
    navigate(`${plan.id}`);
  };

  const handleSave = async (planData) => {
    if (!selectedPlan) return;

    setSaving(true);
    setError(null);
    try {
      await api.patch(`/admin/plans/${selectedPlan.id}`, planData);
      const updatedPlans = await fetchPlans();
      const refreshedPlan = updatedPlans.find(
        (planItem) => String(planItem.id) === String(selectedPlan.id)
      );
      if (refreshedPlan) {
        setSelectedPlan(refreshedPlan);
      }
      setModalOpen(false);
      showSuccess("Plan actualizado correctamente");
    } catch (err) {
      console.error("Error saving plan:", err);
      setError("Error al guardar los cambios");
      showError("Error al guardar los cambios");
    } finally {
      setSaving(false);
    }
  };

  const content = (
    <>
      {error && <div className={styles.error}>{error}</div>}
      <div className={styles.contentRow}>
        <h3 className={styles.title}>Editar Planes</h3>
        <div className={styles.plansGrid}>
          {plans.map((plan) => {
            return (
              <div key={plan.id} className={styles.planItem}>
                <div
                  className={styles.inputWrapper}
                  onClick={() => handleEdit(plan)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleEdit(plan);
                    }
                  }}
                  aria-label={`Editar plan ${plan.name}`}
                >
                  <Input
                    type="text"
                    value={plan.name}
                    readOnly
                    className={styles.input}
                    placeholder="Nombre del plan"
                    rounded="small"
                    onClick={() => handleEdit(plan)}
                  />
                  <button
                    className={styles.editButton}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEdit(plan);
                    }}
                    type="button"
                    aria-label="Editar plan"
                  >
                    <EditIcon width={16} height={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.contentRow}>
          <h3 className={styles.title}>Editar Planes</h3>
          <div className={styles.loading}>
            <span style={{ marginRight: "8px" }}>Cargando planes </span>
            <Spinner color="primary" size="small" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.mobileCard}>{content}</div>
      <div className={styles.desktopView}>{content}</div>
      <Modal
        isOpen={isMobile && modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          selectedPlan
            ? `EDITAR PLANES - ${selectedPlan.name?.toUpperCase()}`
            : "EDITAR PLANES"
        }
        showCloseButton
        size="large"
        titleClassName={styles.modalTitle}
      >
        <PlanEditForm plan={selectedPlan} onSave={handleSave} saving={saving} />
      </Modal>
    </div>
  );
}
