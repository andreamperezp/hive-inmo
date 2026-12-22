import React, { useMemo, useCallback } from "react";
import { useLocation, useNavigate, Outlet } from "react-router";
import styles from "@/styles/pages/gestion.module.scss";
import VolverButton from "@/components/gestion/VolverButton/VolverButton";
import { PAYMENTS_ENABLED } from "@/constants/features";

const GestionPage = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const tabs = useMemo(
    () => [
      { key: "publicaciones", label: "Publicaciones" },
      { key: "aprobaciones", label: "Aprobaciones" },
      { key: "anuncios", label: "Anuncios" },
      ...(PAYMENTS_ENABLED ? [{ key: "planes", label: "Planes y Pagos" }] : []),
      { key: "usuarios", label: "Usuarios" },
    ],
    []
  );

  const pathSegments = location.pathname.split("/").filter(Boolean);
  const maybeChild = pathSegments[1]; // ['gestion', '<child>']
  const activeKey = maybeChild || tabs[0].key;

  // Check if we're on the edit plan page (planes/:id)
  const isEditPlanPage = maybeChild === "planes" && pathSegments[2];

  const onSelect = useCallback(
    (key) => {
      navigate(key); // relative to /gestion
    },
    [navigate]
  );

  return (
    <div className={styles.page}>
      {isEditPlanPage && (
        <div className={styles.volverContainer}>
          <VolverButton />
        </div>
      )}
      <div className={styles.tabs}>
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`${styles.mobileTab} ${
              activeKey === t.key ? styles.mobileTabActive : ""
            }`}
            onClick={() => onSelect(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <Outlet />
    </div>
  );
};

export default GestionPage;
