import React from "react";
import styles from "./UserCard.module.scss";
import Dropdown from "@/components/ui/Dropdown/Dropdown";
import AlertIcon from "@/assets/circle-warning.svg?react";
import LockIcon from "@/assets/stop-warning.svg?react";
import DeleteIcon from "@/assets/user-remove.svg?react";
import { PAYMENTS_ENABLED } from "@/constants/features";

const UserCard = ({ user, onWarning, onBlockToggle, onDelete }) => {
  const formatId = (id, userCode) =>
    `#${String(userCode || id || "").slice(-5)}`;

  const toDisplayAccountType = (key) => {
    const map = {
      persona: "Persona",
      empresa: "Inmobiliaria",
      parque_industrial: "Inmobiliaria",
    };
    return map[key] || "Persona";
  };

  const toDisplayPlan = (typePlan) => {
    const map = { free: "Todos", basic: "BÁSICO", full: "FULL" };
    const val = map[typePlan] || "Todos";
    return val;
  };

  const isBlocked = (user) => {
    return Boolean(!user?.isActive);
  };
  const headerTitle = (
    <div className={styles.cardHeader}>
      <div className={styles.id}>ID {formatId(user.id, user.userCode)}</div>
      <div className={styles.nameField}>
        <span className={styles.label}>Nombre y Apellido:</span>
        <span className={styles.value}>
          {user.firstName} {user.lastName || ""}
        </span>
      </div>
    </div>
  );
  return (
    <div className={styles.card}>
      <Dropdown title={headerTitle} className={styles.dropdown} noBorder={true}>
        <div className={styles.cardContent}>
          <div className={styles.field}>
            <span className={styles.label}>Tipo de cuenta:</span>
            <span className={styles.value}>
              {toDisplayAccountType(user.key)}
            </span>
          </div>

          {PAYMENTS_ENABLED && (
            <div className={styles.field}>
              <span className={styles.label}>Plan:</span>
              <span className={styles.value}>{toDisplayPlan(user.typePlan)}</span>
            </div>
          )}

          <div className={styles.field}>
            <span className={styles.label}>Correo:</span>
            <span className={styles.value}>{user.email}</span>
          </div>

          <div className={styles.field}>
            <span className={styles.label}>Contacto:</span>
            <span className={styles.value}>{user.phone || "N/A"}</span>
          </div>

          <div className={styles.field}>
            <span className={styles.label}>Rubro:</span>
            <span className={styles.value}>{user.industry || "N/A"}</span>
          </div>

          <div className={styles.field}>
            <span className={styles.label}>Inmobiliaria:</span>
            <span className={styles.value}>{user.company || "N/A"}</span>
          </div>
        </div>
      </Dropdown>

      <div className={styles.cardFooter}>
        <button
          type="button"
          className={styles.actionNeutral}
          onClick={() => onWarning(user)}
          title="Advertir"
        >
          <span className={styles.svgIcon}>
            <AlertIcon />
          </span>
        </button>
        <button
          type="button"
          className={
            styles.actionDanger +
            " " +
            (isBlocked(user) ? styles.actionIconBlocked : "")
          }
          onClick={() => onBlockToggle(user)}
          title={isBlocked(user) ? "Desbloquear" : "Bloquear"}
        >
          <span className={styles.svgIcon}>
            <LockIcon />
          </span>
        </button>
        <button
          type="button"
          className={styles.actionNeutral}
          onClick={() => onDelete(user)}
          title="Eliminar"
        >
          <span className={styles.svgIcon}>
            <DeleteIcon />
          </span>
        </button>
      </div>
    </div>
  );
};

export default UserCard;
