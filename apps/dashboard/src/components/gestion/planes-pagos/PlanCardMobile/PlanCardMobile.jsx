"use client";
import React from "react";
import styles from "./PlanCard.module.scss";
import EditIcon from "@/assets/edit-pencil-plans.svg?react";
import ClockIcon from "@/assets/clock.svg?react";
import dayjs from "dayjs";

const formatId = (id) => {
  if (!id) return "—";
  const suffix = String(id).slice(-5);
  return `#${suffix}`;
};

const formatDate = (dateString) => {
  if (!dateString) return "—";
  return dayjs(dateString).format("DD/MM/YYYY");
};

const normalizePlanType = (planType) => {
  if (!planType) return planType;
  const key = String(planType).toLowerCase();
  if (key === "basico") return "basic";
  if (key === "premium") return "full";
  if (key === "gratuito") return "free";
  return key;
};

const PaymentStatusPill = ({ status, planType }) => {
  const normalizedType = normalizePlanType(planType);
  if (normalizedType === "free" || normalizedType === "gratuito") {
    return <span>—</span>;
  }

  const isActive = status === "pagado" || status === "active";
  const isPending = status === "pendiente" || status === "pending";

  if (isActive) {
    return (
      <span className={styles.statusPill + " " + styles.statusActive}>
        <span className={styles.statusDot}></span>
        Activa
      </span>
    );
  }

  if (isPending) {
    return (
      <span className={styles.statusPill + " " + styles.statusPending}>
        <span className={styles.statusDot}></span>
        Pendiente
      </span>
    );
  }

  return <span>—</span>;
};

const SubscriptionBadge = ({ planInfo }) => {
  if (!planInfo?.planType) return <span>—</span>;

  const normalizedPlanType = normalizePlanType(planInfo.planType);

  const planMap = {
    free: { className: styles.planGratuito },
    basic: { className: styles.planSocio },
    full: { className: styles.planPartner },
    // Legacy support
    gratuito: { className: styles.planGratuito },
    socio: { className: styles.planSocio },
    partner: { className: styles.planPartner },
  };

  const plan = planMap[normalizedPlanType] || { className: "" };
  const label = planInfo.planName || planInfo.planType || "—";

  return (
    <span className={`${styles.subscriptionBadge} ${plan.className}`}>
      {label}
    </span>
  );
};

const PlanCardMobile = ({ user, onEdit, onHistory }) => {
  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <div className={styles.id}>ID {formatId(user.id)}</div>
        <SubscriptionBadge planInfo={user.planInfo} />
      </div>

      <div className={styles.cardContent}>
        <div className={styles.field}>
          <span className={styles.label}>Nombre y Apellido:</span>
          <span className={styles.value}>
            {user.firstName || "—"} {user.lastName || ""}
          </span>
        </div>

        <div className={styles.field}>
          <span className={styles.label}>Fecha de pago:</span>
          <span className={styles.value}>
            {formatDate(user.planInfo?.planPaymentDate)}
          </span>
        </div>

        <div className={styles.field}>
          <span className={styles.label}>Pago:</span>
          <span className={styles.value}>
            <PaymentStatusPill
              status={user.planInfo?.planStatus}
              planType={user.planInfo?.planType}
            />
          </span>
        </div>

        <div className={styles.field}>
          <span className={styles.label}>Correo:</span>
          <span className={styles.value}>{user.email || "—"}</span>
        </div>

        <div className={styles.field}>
          <span className={styles.label}>Rubro:</span>
          <span className={styles.value}>{user.industry || "—"}</span>
        </div>

        <div className={styles.field}>
          <span className={styles.label}>Inmobiliaria:</span>
          <span className={styles.value}>{user.company || "—"}</span>
        </div>
      </div>

      <div className={styles.cardFooter}>
        <button className={styles.editButton} onClick={() => onEdit(user)}>
          <span>Editar plan</span>
          <EditIcon />
        </button>
        <button className={styles.historyButton} onClick={() => onHistory(user)}>
          <span>Historial</span>
          <ClockIcon />
        </button>
      </div>
    </div>
  );
};

export default PlanCardMobile;
