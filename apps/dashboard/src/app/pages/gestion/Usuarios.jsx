import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLocation } from "react-router";
import { useRegisterFilters } from "@/contexts/FiltersContext";
import sheetStyles from "@/components/gestion/filters/filters.module.scss";
import styles from "@/styles/pages/gestion.module.scss";
import userStyles from "@/styles/pages/usuarios.module.scss";
import {
  Select,
  Input,
  Pagination,
  Button,
  ConfirmModal,
  WarningModal,
  Toast,
  Dropdown,
  FilterOptionList,
  PageSkeleton,
} from "@/components/ui";
import pubStyles from "@/styles/pages/publicaciones.module.scss";
import UserCard from "@/components/gestion/usuarios/UserCard/UserCard";
import DataTable from "@/components/ui/DataTable/DataTable";
import { api } from "@/utils/api";
import { sendWarning } from "@/services/warnings";
import { updateUserStatus, deleteUser } from "@/services/auth";
import AlertIcon from "@/assets/circle-warning.svg?react";
import LockIcon from "@/assets/stop-warning.svg?react";
import DeleteIcon from "@/assets/user-remove.svg?react";
import SearchIcon from "@/assets/search.svg?react";
import searchIcon from "@/assets/search.svg";
import { PAYMENTS_ENABLED } from "@/constants/features";
import { getAppUrl } from "@/utils/appUrl";
const roleOptions = [
  { value: "", label: "Todos" },
  { value: "persona", label: "Persona" },
  { value: "empresa", label: "Inmobiliaria" },
];

// const sectorOptions = [
//   { value: '', label: 'Todos' },
//   { value: 'Metalúrgico', label: 'Metalúrgico' },
//   { value: 'Tecnología', label: 'Tecnología' },
//   { value: 'Parques Industriales', label: 'Parques Industriales' },
// ];

const toDisplayAccountType = (key) => {
  if (!key) return "Persona";
  const map = {
    persona: "Persona",
    empresa: "Inmobiliaria",
    parque_industrial: "Inmobiliaria",
  };
  return map[key] || "Persona";
};

const toDisplayPlan = (typePlan) => {
  if (!typePlan) return "Todos";
  const map = {
    free: "Todos",
    basic: "Básico",
    full: "Full",
  };
  return map[typePlan] || "Todos";
};

const formatId = (id, userCode) => {
  const raw = userCode || id || "";
  const suffix = String(raw).slice(-5);
  return `#${suffix}`;
};

const GestionUsuariosPage = () => {
  const { pathname } = useLocation();
  const [role, setRole] = useState("");
  const [plan, setPlan] = useState("");
  const [sector, setSector] = useState("");
  const [query, setQuery] = useState("");
  const [email, setEmail] = useState("");

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const isAppendingRef = useRef(false);
  const debouncedQuery = useDebounced(query, 400);

  const [plansCatalog, setPlansCatalog] = useState([]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(currentPage),
        limit: String(pageSize),
        plan: plan ? plan : "",
        dateFrom: "",
        dateTo: "",
        search: debouncedQuery,
        email: email,
        role: role,
        sector: sector,
      });

      const response = await api.get(`/admin/users/approval?${params}`);

      const incoming = response?.data?.data || [];
      if (isAppendingRef.current) {
        setUsers((prev) => [...prev, ...incoming]);
      } else {
        setUsers(incoming);
      }

      const pg = response?.data?.pagination;
      if (pg) {
        setTotalItems(pg.total || 0);
        setTotalPages(pg.pages || 0);
        setCurrentPage(pg.page || 1);
      } else {
        const total = response?.data?.total || 0;
        setTotalItems(total);
        setTotalPages(Math.ceil(total / pageSize));
      }
    } catch (err) {
      console.error("Error fetching users:", err);
      setUsers([]);
      setTotalItems(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
      isAppendingRef.current = false;
    }
  }, [currentPage, pageSize, plan, debouncedQuery, email, role, sector]);

  // Get dynamic labels from plans catalog
  const getPlanLabel = useCallback(
    (planType) => {
      if (!planType) return "—";

      // Fallback labels while catalog is loading
      const fallbackLabels = {
        free: "Gratuito",
        basic: "Básico",
        full: "Full",
      };

      if (!plansCatalog.length) {
        return fallbackLabels[planType] || planType;
      }

      const plan = plansCatalog.find(
        (p) =>
          p.key === planType || p.type === planType || p.planType === planType
      );
      return (
        plan?.name ||
        plan?.title ||
        plan?.label ||
        fallbackLabels[planType] ||
        planType
      );
    },
    [plansCatalog]
  );

  const fetchPlansCatalog = useCallback(async () => {
    try {
      const response = await api.get("/plans");
      const incomingPlans = response?.data || [];
      setPlansCatalog(incomingPlans);
    } catch (err) {
      console.error("Error fetching plans catalog:", err);
      setPlansCatalog([]);
    }
  }, []);

  // Dynamic plan options based on catalog
  const planOptions = useMemo(() => {
    return [
      { value: "", label: "Todos" },
      { value: "free", label: getPlanLabel("free") },
      { value: "basic", label: getPlanLabel("basic") },
      { value: "full", label: getPlanLabel("full") },
    ];
  }, [getPlanLabel]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    if (PAYMENTS_ENABLED) fetchPlansCatalog();
  }, [fetchPlansCatalog]);
  // Mobile Filters Sheet registration
  const UsuariosFilters = () => (
    <div className={sheetStyles.sheetContent}>
      {PAYMENTS_ENABLED && (
        <Dropdown title="Plan">
          <FilterOptionList
            options={planOptions
              .slice(1)
              .map((o) => ({ id: o.value || "", label: o.label }))}
            value={plan || null}
            onChange={(next) => setPlan(next ?? "")}
          />
        </Dropdown>
      )}
      <Dropdown title="Tipo de cuenta">
        <FilterOptionList
          options={roleOptions
            .slice(1)
            .map((o) => ({ id: o.value || "", label: o.label }))}
          value={role || null}
          onChange={(next) => setRole(next ?? "")}
        />
      </Dropdown>
      <div className={sheetStyles.bottomAction}>
        <Button
          onClick={clearFilters}
          variant="link"
          disabled={!role && !plan && !sector && !query && !email}
        >
          Limpiar filtros
        </Button>
      </div>
    </div>
  );

  const getIsActive = useCallback(() => {
    return Boolean(role || plan || sector || query || email);
  }, [role, plan, sector, query, email]);

  useRegisterFilters(pathname, UsuariosFilters, getIsActive);

  const handlePageChange = (page) => setCurrentPage(page);
  const handlePageSizeChange = (size) => {
    setPageSize(size);
    setCurrentPage(1);
  };

  const handleLoadMore = () => {
    if (currentPage < totalPages && !loading) {
      isAppendingRef.current = true;
      setCurrentPage((p) => p + 1);
    }
  };

  const clearFilters = () => {
    setRole("");
    setPlan("");
    setSector("");
    setQuery("");
    setEmail("");
    setCurrentPage(1);
  };

  const handleQueryChange = (e) => {
    setQuery(e.target.value);
    setCurrentPage(1); // Reset to first page when filter changes
  };

  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    type: null,
    user: null,
  });
  const [warningModalState, setWarningModalState] = useState({
    isOpen: false,
    user: null,
  });
  const [toastState, setToastState] = useState({
    showToast: false,
    status: 200,
    textSuccess: "",
    textError: "",
  });

  const openDeleteModal = (user) => {
    setConfirmState({ isOpen: true, type: "delete", user });
  };

  const openBlockModal = (user) => {
    setConfirmState({ isOpen: true, type: "block", user });
  };

  const openWarningModal = (user) => {
    setWarningModalState({ isOpen: true, user });
  };

  const closeConfirm = () =>
    setConfirmState({ isOpen: false, type: null, user: null });
  const closeWarningModal = () =>
    setWarningModalState({ isOpen: false, user: null });
  const isUserBlocked = (user) => {
    return Boolean(!user?.isActive);
  };

  const columns = useMemo(
    () => [
      {
        key: "id",
        label: "ID",
        render: (_value, row) => (
          <span className={styles.id}>{formatId(row.id, row.userCode)}</span>
        ),
      },
      {
        key: "name",
        label: "Nombre",
        render: (_value, row) => (
          <a
            href={`${getAppUrl()}/perfil/${row.id}`}
            className={styles.name}
            style={{ textDecoration: "underline" }}
          >
            {row.firstName} {row.lastName || ""}
          </a>
        ),
      },
      {
        key: "accountType",
        label: "Tipo",
        render: (_value, row) => (
          <span className={styles.sector}>{toDisplayAccountType(row.key)}</span>
        ),
      },
      ...(PAYMENTS_ENABLED
        ? [
            {
              key: "plan",
              label: "Plan",
              render: (_value, row) => (
                <span className={styles.company}>
                  {row.planInfo?.planName || "—"}
                </span>
              ),
            },
          ]
        : []),
      {
        key: "email",
        label: "Correo",
        render: (_value, row) => (
          <span className={styles.email}>{row.email}</span>
        ),
      },
      {
        key: "phone",
        label: "Contacto",
        render: (_value, row) => (
          <span className={styles.contact}>{row.phone || "—"}</span>
        ),
      },
      {
        key: "sector",
        label: "Rubro",
        render: (_value, row) => (
          <span className={styles.sector}>{row.industry || "N/A"}</span>
        ),
      },
      {
        key: "company",
        label: "Inmobiliaria",
        render: (_value, row) => (
          <span className={styles.company}>{row.company || "N/A"}</span>
        ),
      },
      {
        key: "warnings",
        label: "Advert.",
        render: (_value, row) => (
          <span className={styles.contact}>
            {row.moderationStats?.warningCount ?? 0}
          </span>
        ),
      },
      {
        key: "blocks",
        label: "Bloqueos",
        render: (_value, row) => (
          <span className={styles.contact}>
            {row.moderationStats?.blockCount ?? 0}
          </span>
        ),
      },
      {
        key: "actions",
        label: "Acciones",
        render: (_v, row) => (
          <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
            <button
              type="button"
              title="Eliminar"
              className={userStyles.actionIcon}
              onClick={() => openDeleteModal(row)}
            >
              <DeleteIcon />
            </button>
            <button
              type="button"
              title="Advertir"
              className={userStyles.actionIcon}
              onClick={() => openWarningModal(row)}
            >
              <AlertIcon />
            </button>
            <button
              type="button"
              title={isUserBlocked(row) ? "Desbloquear" : "Bloquear"}
              className={
                userStyles.actionIcon +
                " " +
                (isUserBlocked(row) ? userStyles.actionIconBlocked : "")
              }
              onClick={() => openBlockModal(row)}
            >
              <LockIcon />
            </button>
          </div>
        ),
      },
    ],
    []
  );

  // Show skeleton loading state
  if (loading && users.length === 0) {
    return <PageSkeleton variant="usuarios" />;
  }

  return (
    <div>
      <div className={styles.headerRow}>
        <div className={styles.headerTitle}>
          <h2 className={styles.titleGestion}>usuarios</h2>
          <p className={styles.headerDesc}>Todas las cuentas de la red. Buscá, revisá advertencias o bloqueá.</p>
        </div>
        <div className={userStyles.filtersRow}>
          {PAYMENTS_ENABLED && (
            <Select
              value={plan}
              onChange={setPlan}
              label="Plan"
              options={planOptions}
              truncate
            />
          )}
          <Select
            value={role}
            onChange={setRole}
            label="Tipo de cuenta"
            options={roleOptions}
            style={{ width: "180px" }}
            truncate
          />
          {/* <Select
            value={sector}
            onChange={setSector}
            label="Sector"
            options={sectorOptions}
            style={{ width: '180px' }}
            truncate
          /> */}
          <Input
            placeholder="Buscar"
            value={query}
            onChange={handleQueryChange}
            rounded="large"
            iconPosition="right"
            icon={<SearchIcon />}
            style={{ maxWidth: "300px" }}
            className={styles.searchInput}
          />
          <Button
            onClick={clearFilters}
            variant="link"
            disabled={!role && !plan && !sector && !query && !email}
          >
            Limpiar filtros
          </Button>
        </div>
      </div>

      <DataTable
        data={users}
        columns={columns}
        loading={loading && users.length > 0}
        className="usuarios-table"
      />

      {/* Mobile cards grid */}
      <div className={pubStyles.noShowDesktop}>
        <Input
          placeholder="Buscar"
          value={query}
          onChange={handleQueryChange}
          rounded="large"
          iconPosition="right"
          icon={
            <img className={styles.searchIcon} src={searchIcon} alt="search" />
          }
          className={styles.searchInput}
        />
      </div>
      <div className={pubStyles.cardsGrid}>
        {users.length > 0
          ? users.map((u) => (
              <UserCard
                key={u.id}
                user={u}
                onWarning={openWarningModal}
                onBlockToggle={openBlockModal}
                onDelete={openDeleteModal}
              />
            ))
          : !loading && (
              <div className={pubStyles.noPosts}>No hay usuarios</div>
            )}
      </div>
      {currentPage < totalPages && users.length > 0 && (
        <div className={pubStyles.noShowDesktop}>
          <Button onClick={handleLoadMore} disabled={loading}>
            {loading ? "Cargando…" : "Cargar más"}
          </Button>
        </div>
      )}

      <div className={styles.paginationContainer}>
        <Pagination
            itemName="Cuentas"
          totalItems={totalItems}
          pageSize={pageSize}
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      </div>

      {/* Confirm modal for eliminar / bloquear-desbloquear */}
      {confirmState.isOpen && (
        <ConfirmModal
          isOpen
          onClose={closeConfirm}
          onConfirm={async () => {
            try {
              if (confirmState.type === "block" && confirmState.user) {
                const currentlyBlocked = isUserBlocked(confirmState.user);
                const nextIsActive = currentlyBlocked ? true : false;
                await updateUserStatus(confirmState.user.id, nextIsActive);
                await fetchUsers();
                setToastState({
                  showToast: true,
                  status: 200,
                  textSuccess: currentlyBlocked
                    ? "Usuario desbloqueado"
                    : "Usuario bloqueado",
                  textError: "",
                });
              } else if (confirmState.type === "delete" && confirmState.user) {
                await deleteUser(confirmState.user.id);
                await fetchUsers();
                setToastState({
                  showToast: true,
                  status: 200,
                  textSuccess: "Usuario eliminado",
                  textError: "",
                });
              }
            } catch (error) {
              console.error(
                "Error al actualizar estado del usuario:",
                error?.message || error
              );
              setToastState({
                showToast: true,
                status: 404,
                textSuccess: "",
                textError:
                  "Error al " +
                  (confirmState.type === "delete"
                    ? "eliminar"
                    : "actualizar estado") +
                  " del usuario",
              });
            } finally {
              closeConfirm();
            }
          }}
          title={
            confirmState.type === "delete" ? (
              <>
                ¿Estás seguro que querés{" "}
                <span style={{ fontWeight: 700 }}>
                  eliminar a este usuario?
                </span>
              </>
            ) : (
              <>
                ¿Estás seguro que querés{" "}
                <span style={{ fontWeight: 700 }}>
                  {isUserBlocked(confirmState.user)
                    ? "desbloquear"
                    : "bloquear"}{" "}
                  a este usuario?
                </span>
              </>
            )
          }
          icon={confirmState.type === "delete" ? DeleteIcon : LockIcon}
          confirmText={
            confirmState.type === "delete"
              ? "Sí, eliminar usuario"
              : `Sí, ${
                  isUserBlocked(confirmState.user) ? "desbloquear" : "bloquear"
                } usuario`
          }
          cancelText="Cancelar"
          confirmVariant="secondary"
          iconSize={40}
          iconStyle={{ color: "#22262A" }}
          confirmButtonStyle={{
            backgroundColor: "#E6E6E6",
            color: "#22262A",
            borderColor: "#E6E6E6",
          }}
        />
      )}

      {/* Warning modal */}
      {warningModalState.isOpen && (
        <WarningModal
          isOpen={warningModalState.isOpen}
          onClose={closeWarningModal}
          user={warningModalState.user}
          onSubmit={async (warningData) => {
            try {
              await sendWarning(
                warningModalState.user.id,
                warningData,
                warningData.imageFile
              );

              // Show success toast
              setToastState({
                showToast: true,
                status: 200,
                textSuccess: "Advertencia enviada exitosamente",
                textError: "",
              });

              // Reload users data
              await fetchUsers();
            } catch (error) {
              console.error("Error al enviar advertencia:", error.message);

              // Show error toast
              setToastState({
                showToast: true,
                status: 404,
                textSuccess: "",
                textError: error.message || "Error al enviar advertencia",
              });
            }
          }}
        />
      )}

      {/* Toast notifications */}
      <Toast
        showToast={toastState.showToast}
        setShowToast={(show) =>
          setToastState((prev) => ({ ...prev, showToast: show }))
        }
        status={toastState.status}
        textSuccess={toastState.textSuccess}
        textError={toastState.textError}
        duration={3000}
      />
    </div>
  );
};

function useDebounced(value, delayMs) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(id);
  }, [value, delayMs]);
  return debounced;
}

export default GestionUsuariosPage;
