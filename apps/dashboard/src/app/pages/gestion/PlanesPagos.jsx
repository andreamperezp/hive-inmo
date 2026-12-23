"use client";
import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useLocation } from "react-router";
import { useRegisterFilters } from "@/contexts/FiltersContext";
import styles from "@/styles/pages/gestion.module.scss";
import pageStyles from "@/styles/pages/planes-pagos.module.scss";
import sheetStyles from "@/components/gestion/filters/filters.module.scss";
import {
  Select,
  Input,
  Button,
  Pagination,
  DataTable,
  Dropdown,
  FilterOptionList,
  PageSkeleton,
} from "@/components/ui";
import { api } from "@/utils/api";
import dayjs from "dayjs";
import EditIcon from "@/assets/edit-pencil-plans.svg?react";
import ClockIcon from "@/assets/clock.svg?react";
import searchIcon from "@/assets/search.svg";
import PlanCard from "@/components/gestion/planes-pagos/PlanCardMobile/PlanCardMobile";
import PlanEditModal from "@/components/gestion/planes-pagos/PlanEditModal/PlanEditModal";
import PlanPricesCard from "@/components/gestion/planes-pagos/PlanPricesCard/PlanPricesCard";
import PaymentHistoryModal from "@/components/gestion/planes-pagos/PaymentHistoryModal/PaymentHistoryModal";
import { useSubscriptionHistory } from "@/hooks/useSubscriptionHistory";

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
  // Si el plan es gratuito o free, mostrar "—"
  const normalizedType = normalizePlanType(planType);
  if (normalizedType === "free" || normalizedType === "gratuito") {
    return <span>—</span>;
  }

  const isActive = status === "pagado" || status === "active";
  const isPending = status === "pendiente" || status === "pending";

  if (isActive) {
    return (
      <span className={pageStyles.statusPill + " " + pageStyles.statusActive}>
        <span className={pageStyles.statusDot}></span>
        Activa
      </span>
    );
  }

  if (isPending) {
    return (
      <span className={pageStyles.statusPill + " " + pageStyles.statusPending}>
        <span className={pageStyles.statusDot}></span>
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
    free: { className: pageStyles.planGratuito },
    basic: { className: pageStyles.planSocio },
    full: { className: pageStyles.planPartner },
    // Legacy support
    gratuito: { className: pageStyles.planGratuito },
    socio: { className: pageStyles.planSocio },
    partner: { className: pageStyles.planPartner },
  };

  const plan = planMap[normalizedPlanType] || { className: "" };
  const label = planInfo.planName || planInfo.planType || "—";

  return (
    <span className={`${pageStyles.subscriptionBadge} ${plan.className}`}>
      {label}
    </span>
  );
};

const GestionPlanesPagosPage = () => {
  const { pathname } = useLocation();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Filters
  const [subscription, setSubscription] = useState("");
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounced(query, 400);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [plansCatalog, setPlansCatalog] = useState([]);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [selectedUserForHistory, setSelectedUserForHistory] = useState(null);

  // Payment history hook
  const {
    data: historyData,
    loading: historyLoading,
    error: historyError,
    currentPage: historyCurrentPage,
    totalPages: historyTotalPages,
    nextPage: historyNextPage,
    prevPage: historyPrevPage,
  } = useSubscriptionHistory(selectedUserForHistory?.id);

  // Get dynamic labels from plans catalog
  const getPlanLabel = useCallback(
    (planType) => {
      if (!planType || !plansCatalog.length) return planType || "—";
      const plan = plansCatalog.find(
        (p) =>
          p.key === planType || p.type === planType || p.planType === planType
      );
      return plan?.name || plan?.title || plan?.label || planType;
    },
    [plansCatalog]
  );

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(currentPage),
        limit: String(pageSize),
        search: debouncedQuery,
        plan: subscription ? subscription : "",
        planStatus: status,
      });

      const response = await api.get(`/admin/users/approval?${params}`);

      const incoming = response?.data?.data || [];
      const normalizedUsers = incoming.map((user) => {
        const normalizedType = normalizePlanType(user?.planInfo?.planType);
        if (!user?.planInfo) return user;
        return {
          ...user,
          planInfo: { ...user.planInfo, planType: normalizedType },
        };
      });
      setUsers(normalizedUsers);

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
    }
  }, [currentPage, pageSize, debouncedQuery, subscription, status]);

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

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    fetchPlansCatalog();
  }, [fetchPlansCatalog]);

  // Mobile Filters Sheet registration
  const PlanesPagosFilters = () => (
    <div className={sheetStyles.sheetContent}>
      <Dropdown title="Suscripción">
        <FilterOptionList
          options={[
            { id: "", label: "Todos" },
            { id: "free", label: getPlanLabel("free") },
            { id: "basic", label: getPlanLabel("basic") },
            { id: "full", label: getPlanLabel("full") },
          ]}
          value={subscription || null}
          onChange={(next) => setSubscription(next ?? "")}
        />
      </Dropdown>
      {/* <Dropdown title="Estado">
        <FilterOptionList
          options={[
            { id: "", label: "Todos" },
            { id: "pagado", label: "Aprobados" },
            { id: "pendiente", label: "Pendiente" },
          ]}
          value={status || null}
          onChange={(next) => setStatus(next ?? "")}
        />
      </Dropdown> */}
      <div className={sheetStyles.bottomAction}>
        <Button
          onClick={() => {
            setSubscription("");
            setStatus("");
            setQuery("");
            setCurrentPage(1);
          }}
          variant="link"
          disabled={!subscription && !status && !query}
        >
          Limpiar filtros
        </Button>
      </div>
    </div>
  );

  const getIsActive = useCallback(() => {
    return Boolean(subscription || status || query);
  }, [subscription, status, query]);

  useRegisterFilters(pathname, PlanesPagosFilters, getIsActive);

  const handlePageChange = (page) => setCurrentPage(page);
  const handlePageSizeChange = (size) => {
    setPageSize(size);
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setSubscription("");
    setStatus("");
    setQuery("");
    setCurrentPage(1);
  };

  const handleQueryChange = (e) => {
    setQuery(e.target.value);
    setCurrentPage(1); // Reset to first page when filter changes
  };

  const handleEdit = (user) => {
    setSelectedUser(user);
    setEditModalOpen(true);
  };

  const handleHistory = (user) => {
    setSelectedUserForHistory(user);
    setHistoryModalOpen(true);
  };

  const handleSavePlan = async (planData) => {
    if (!planData?.userId || !planData?.planActual) return;

    try {
      await api.patch(`/admin/users/${planData.userId}/plan`, {
        planActual: planData.planActual,
      });
      await fetchUsers();
      setEditModalOpen(false);
      setSelectedUser(null);
    } catch (error) {
      console.error("Error saving plan:", error);
    }
  };

  const columns = useMemo(
    () => [
      {
        key: "id",
        label: "ID",
        render: (_value, row) => (
          <span className={pageStyles.id}>{formatId(row.id)}</span>
        ),
      },
      {
        key: "paymentDate",
        label: "FECHA DE PAGO",
        render: (_value, row) => (
          <span className={styles.date + " " + pageStyles.titleDark}>
            {formatDate(row.planInfo?.planPaymentDate)}
          </span>
        ),
      },
      {
        key: "payment",
        label: "PAGO",
        render: (_value, row) => (
          <PaymentStatusPill
            status={row.planInfo?.planStatus}
            planType={row.planInfo?.planType}
          />
        ),
      },
      {
        key: "name",
        label: "NOMBRE Y APELLIDO",
        render: (_value, row) => (
          <span className={styles.name + " " + pageStyles.titleDark}>
            {row.firstName || "—"} {row.lastName || ""}
          </span>
        ),
      },
      {
        key: "email",
        label: "CORREO",
        render: (_value, row) => (
          <span className={styles.email + " " + pageStyles.titleDark}>{row.email || "—"}</span>
        ),
      },
      {
        key: "industry",
        label: "RUBRO",
        render: (_value, row) => (
          <span className={styles.sector + " " + pageStyles.titleDark}>{row.industry || "—"}</span>
        ),
      },
      {
        key: "company",
        label: "EMPRESA",
        render: (_value, row) => (
          <span className={styles.company + " " + pageStyles.titleDark}>{row.company || "—"}</span>
        ),
      },
      {
        key: "subscription",
        label: "SUSCRIPCIÓN",
        render: (_value, row) => <SubscriptionBadge planInfo={row.planInfo} />,
      },
      {
        key: "edit",
        label: "EDITAR",
        render: (_value, row) => (
          <button
            type="button"
            className={pageStyles.iconButton}
            title="Editar"
            onClick={() => handleEdit(row)}
          >
            <EditIcon />
          </button>
        ),
      },
      {
        key: "history",
        label: "HISTORIAL",
        render: (_value, row) => (
          <button
            type="button"
            className={pageStyles.iconButton}
            title="Historial de pagos"
            onClick={() => handleHistory(row)}
          >
            <ClockIcon />
          </button>
        ),
      },
    ],
    []
  );

  if (loading && users.length === 0) {
    return <PageSkeleton variant="usuarios" />;
  }
  return (
    <div className={pageStyles.container}>
      <div className={styles.headerRow}>
        <div className={styles.headerTitle}>
          <h2 className={styles.titleGestion}>planes y pagos</h2>
          <p className={styles.headerDesc}>Planes, precios e historial de pagos.</p>
        </div>
        <div className={pageStyles.filtersRow}>
          <Select
            value={subscription}
            onChange={setSubscription}
            label="Suscripción"
            options={[
              { value: "", label: "Todos" },
              { value: "free", label: getPlanLabel("free") },
              { value: "basic", label: getPlanLabel("basic") },
              { value: "full", label: getPlanLabel("full") },
            ]}
            truncate
          />
          {/* <Select
            value={status}
            onChange={setStatus}
            label="Estado"
            options={[
              { value: "", label: "Todos" },
              {
                value: "pagado",
                label: (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "5px",
                    }}
                  >
                    <span
                      style={{
                        width: "10px",
                        height: "10px",
                        borderRadius: "50%",
                        backgroundColor: "#F5A623",
                        display: "inline-block",
                      }}
                    />
                    Aprobados
                  </div>
                ),
              },
              {
                value: "pendiente",
                label: (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "5px",
                    }}
                  >
                    <span
                      style={{
                        width: "10px",
                        height: "10px",
                        borderRadius: "50%",
                        backgroundColor: "#FF9500",
                        display: "inline-block",
                      }}
                    />
                    Pendiente
                  </div>
                ),
              },
            ]}
            truncate
            style={{ width: "180px" }}
          /> */}
          <Input
            placeholder="Buscar usuario"
            value={query}
            onChange={handleQueryChange}
            className={styles.searchInput}
            icon={searchIcon}
            iconPosition="right"
            rounded="large"
          />
          <Button
            onClick={clearFilters}
            variant="link"
            disabled={!subscription && !status && !query}
          >
            Limpiar filtros
          </Button>
        </div>
      </div>

      {/* Mobile search */}
      <div className={pageStyles.noShowDesktop}>
        <Input
          placeholder="Buscar usuarios o ID"
          value={query}
          onChange={handleQueryChange}
          className={styles.searchInput}
          icon={
            <img className={styles.searchIcon} src={searchIcon} alt="search" />
          }
          iconPosition="right"
          rounded="large"
        />
      </div>

      <PlanPricesCard />
      <div className={pageStyles.desktopTable}>
        <DataTable
          data={users}
          columns={columns}
          loading={loading && users.length > 0}
          className="planes-pagos"
        />
      </div>
      {/* Mobile cards grid */}
      <div className={pageStyles.cardsGrid}>
        {users.length > 0
          ? users.map((user) => (
            <PlanCard
              key={user.id}
              user={user}
              onEdit={handleEdit}
              onHistory={handleHistory}
            />
          ))
          : !loading && (
            <div className={pageStyles.noUsers}>No hay usuarios</div>
          )}
      </div>

      <div className={styles.paginationContainer}>
        <Pagination
          totalItems={totalItems}
          pageSize={pageSize}
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          itemName="Usuarios"
        />
      </div>

      <PlanEditModal
        isOpen={editModalOpen}
        onClose={() => {
          setEditModalOpen(false);
          setSelectedUser(null);
        }}
        user={selectedUser}
        onSave={handleSavePlan}
        plans={plansCatalog}
      />

      <PaymentHistoryModal
        isOpen={historyModalOpen}
        onClose={() => {
          setHistoryModalOpen(false);
          setSelectedUserForHistory(null);
        }}
        data={historyData}
        loading={historyLoading}
        error={historyError}
        currentPage={historyCurrentPage}
        totalPages={historyTotalPages}
        nextPage={historyNextPage}
        prevPage={historyPrevPage}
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

export default GestionPlanesPagosPage;
