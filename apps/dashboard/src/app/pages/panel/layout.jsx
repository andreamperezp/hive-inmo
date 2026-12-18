import { useEffect } from "react";
import { Outlet, useNavigate, useLocation } from "react-router";
import { useAuth } from "@/contexts/AuthContext";
import FooterMobile from "@/components/layout/FooterMobile/FooterMobile";
import NavbarMobile from "@/components/layout/NavbarMobile/NavbarMobile";
import NavbarDesktop from "@/components/layout/NavbarDesktop/NavbarDesktop";
import styles from "@/styles/layout/layout.module.scss";
import { FiltersProvider } from "@/contexts/FiltersContext";
import FiltersTrigger from "@/components/gestion/filters/FiltersTrigger";
import FiltersSheet from "@/components/gestion/filters/FiltersSheet";
import { SocketProvider } from "@/contexts/SocketContext";
import { PageSkeleton } from "@/components/ui";

const PanelLayout = () => {
  const { user, loading, isSuperAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Get current route segment and map to display title
  const getPageTitle = () => {
    const pathSegments = location.pathname.split("/").filter(Boolean);
    const currentSegment = pathSegments[1]; // ['gestion', '<current>']

    const titleMap = {
      publicaciones: "Publicaciones",
      anuncios: "Anuncios",
      planes: "Planes y Pagos",
      usuarios: "Usuarios",
      mensajes: "Mensajes",
    };

    return titleMap[currentSegment] || "Usuarios";
  };

  useEffect(() => {
    // Check if user is super admin when component mounts
    if (!loading && user && !isSuperAdmin()) {
      navigate("/", { replace: true });
    }
  }, [user, loading, isSuperAdmin, navigate]);

  // Show loading while verifying authentication
  if (loading) {
    return <PageSkeleton variant="default" withNavbars={true} />;
  }

  // If user is not super admin, don't render the panel
  if (!user || !isSuperAdmin()) {
    return null;
  }

  return (
    <SocketProvider>
      <FiltersProvider>
        <NavbarDesktop />
        <NavbarMobile />

        <main className={styles.main}>
          {location.pathname !== "/mensajes" && (
            <div className={styles.titleContainer}>
              <h2 className={styles.titleGestion}>{getPageTitle()}</h2>
              <FiltersTrigger
                routeKey={location.pathname}
                className={styles.filtersIcon}
              />
            </div>
          )}
          <Outlet context={{ user }} />
        </main>
        <FiltersSheet />
        <FooterMobile />
      </FiltersProvider>
    </SocketProvider>
  );
};

export default PanelLayout;
