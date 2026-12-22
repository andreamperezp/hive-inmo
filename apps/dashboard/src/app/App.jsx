import { Routes, Route, Navigate } from "react-router";
import { AuthProvider } from "../contexts/AuthContext";

// Pages
import Login from "@/app/pages/login";
import Gestion from "@/app/pages/gestion";
import Mensajes from "@/app/pages/mensajes";
import GestionPublicaciones from "@/app/pages/gestion/Publicaciones";
import GestionAnuncios from "@/app/pages/gestion/Anuncios";
import GestionPlanesPagos from "@/app/pages/gestion/PlanesPagos";
import PlanEditPage from "@/app/pages/gestion/PlanEditPage";
import GestionUsuarios from "@/app/pages/gestion/Usuarios";
import GestionAprobaciones from "@/app/pages/gestion/Aprobaciones";

// Layout
import WithPanelLayout from "@/components/layout/WithPanelLayout";
import { ToastProvider } from "@/contexts/ToastContext";
import { PAYMENTS_ENABLED } from "@/constants/features";

const AppRouter = () => {
  return (
    <>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/gestion" element={<WithPanelLayout />}>
          <Route element={<Gestion />}>
            <Route index element={<Navigate to="publicaciones" replace />} />
            <Route path="publicaciones" element={<GestionPublicaciones />} />
            <Route path="anuncios" element={<GestionAnuncios />} />
            {PAYMENTS_ENABLED ? (
              <>
                <Route path="planes" element={<GestionPlanesPagos />} />
                <Route path="planes/:id" element={<PlanEditPage />} />
              </>
            ) : (
              <Route path="planes/*" element={<Navigate to="/gestion/publicaciones" replace />} />
            )}
            <Route path="aprobaciones" element={<GestionAprobaciones />} />
            <Route path="usuarios" element={<GestionUsuarios />} />
          </Route>
        </Route>
        <Route path="/mensajes" element={<WithPanelLayout />}>
          <Route index element={<Mensajes />} />
        </Route>
      </Routes>
    </>
  );
};

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppRouter />
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
