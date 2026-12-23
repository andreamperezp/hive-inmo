import { useLocation, Outlet } from "react-router";
import styles from "@/styles/pages/gestion.module.scss";
import VolverButton from "@/components/gestion/VolverButton/VolverButton";

// La navegación entre secciones está en el menú lateral (AdminSidebar)
const GestionPage = () => {
  const location = useLocation();
  const pathSegments = location.pathname.split("/").filter(Boolean);
  const isEditPlanPage = pathSegments[1] === "planes" && pathSegments[2];

  return (
    <div className={styles.page}>
      {isEditPlanPage && (
        <div className={styles.volverContainer}>
          <VolverButton />
        </div>
      )}
      <Outlet />
    </div>
  );
};

export default GestionPage;
