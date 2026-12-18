"use client";
import React, { useState, useEffect, useCallback } from "react";
import { useLocation } from "react-router";
import { useAuth } from "@/contexts/AuthContext";
import { useRegisterFilters } from "@/contexts/FiltersContext";
import styles from "@/styles/pages/gestion.module.scss";
import pageStyles from "@/styles/pages/anuncios.module.scss";
import sheetStyles from "@/components/gestion/filters/filters.module.scss";
import AdsListClient from "@/components/gestion/anuncios/AdsListClient/AdsListClient";
import PriceEditCard from "@/components/gestion/anuncios/PriceEditCard/PriceEditCard";
import { getAdminAds } from "@/services/ads";
import {
  Select,
  Input,
  Button,
  Dropdown,
  FilterOptionList,
  PageSkeleton,
} from "@/components/ui";
import dayjs from "dayjs";
import CloseIcon from "@/assets/close-circle.svg?react";

const GestionAnunciosPage = () => {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const [initialData, setInitialData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Filter states
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");

  // Debounced search
  const [debouncedQuery, setDebouncedQuery] = useState(query);

  // Handle date range changes with validation
  const handleDateFromChange = (value) => {
    setDateFrom(value);
    setCurrentPage(1);
    if (value && dateTo && dayjs(value).isAfter(dayjs(dateTo))) {
      setDateTo("");
    }
  };

  const handleDateToChange = (value) => {
    setDateTo(value);
    setCurrentPage(1);
    if (value && dateFrom && dayjs(value).isBefore(dayjs(dateFrom))) {
      setDateFrom("");
    }
  };

  // Handle estado change
  const handleEstadoChange = (value) => {
    setStatus(value);
    setCurrentPage(1);
  };

  // // Handle search query change
  // const handleQueryChange = (e) => {
  //   setQuery(e.target.value);
  //   setCurrentPage(1);
  // };

  // Clear all filters
  const clearFilters = () => {
    setDateFrom("");
    setDateTo("");
    setStatus("");
    setQuery("");
    setCurrentPage(1);
  };

  // Register filters sheet content for this route
  const AnunciosFilters = () => (
    <div className={sheetStyles.sheetContent}>
      <Dropdown title="Fecha">
        <div className={pageStyles.dateFilterContainer}>
          <div className={pageStyles.dateInputContainer}>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => handleDateFromChange(e.target.value)}
              placeholder="Desde"
              label="Desde"
              className={pageStyles.dateInputMobile}
            />
            {dateFrom && (
              <span
                className={pageStyles.clearButton}
                onClick={() => handleDateFromChange("")}
                aria-label="clear"
                role="button"
              >
                <CloseIcon height={15} width={15} />
              </span>
            )}
          </div>
          <div className={pageStyles.dateInputContainer}>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => handleDateToChange(e.target.value)}
              placeholder="Hasta"
              label="Hasta"
              className={pageStyles.dateInputMobile}
            />
            {dateTo && (
              <span
                className={pageStyles.clearButton}
                onClick={() => handleDateToChange("")}
                aria-label="clear"
                role="button"
              >
                <CloseIcon height={15} width={15} />
              </span>
            )}
          </div>
        </div>
      </Dropdown>
      <Dropdown title="Estado">
        <FilterOptionList
          options={[
            { id: "active", label: "ACTIVA", color: "#34C759" },
            { id: "pending", label: "PENDIENTE", color: "#FF9500" },
            { id: "cancelled", label: "CANCELADO", color: "#FF3B30" },
            { id: "inactive", label: "FINALIZADO", color: "#8E8E93" },
          ]}
          value={status || null}
          onChange={(next) => handleEstadoChange(next ?? "")}
        />
      </Dropdown>
      <div className={sheetStyles.bottomAction}>
        <Button
          onClick={clearFilters}
          variant="link"
          disabled={!status && !dateFrom && !dateTo && !query}
        >
          Limpiar filtros
        </Button>
      </div>
    </div>
  );

  const getIsActive = useCallback(() => {
    return Boolean(status || dateFrom || dateTo || query);
  }, [status, dateFrom, dateTo, query]);

  useRegisterFilters(pathname, AnunciosFilters, getIsActive);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 500);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const fetchAds = async () => {
      if (!user?.id) {
        setLoading(false);
        return;
      }

      try {
        const response = await getAdminAds({
          adminId: user.id,
          page: currentPage,
          limit: pageSize,
          dateFrom,
          dateTo,
          status,
          search: debouncedQuery,
        });
        setInitialData(response);
      } catch (error) {
        console.error("Error loading ads:", error);
        setInitialData({ ads: [] });
      } finally {
        setLoading(false);
      }
    };

    fetchAds();
  }, [user, currentPage, pageSize, dateFrom, dateTo, status, debouncedQuery]);

  if (loading) {
    return <PageSkeleton variant="publicaciones" />;
  }

  if (!user?.id) {
    return (
      <div className={pageStyles.container}>
        <h2 className={styles.headerTitle + " " + styles.titleGestion}>
          Anuncios
        </h2>
        <p>No se pudo cargar la información del usuario</p>
      </div>
    );
  }

  return (
    <div>
      <div className={styles.headerRow}>
        <h2 className={styles.headerTitle + " " + styles.titleGestion}>
          Anuncios
        </h2>
        <div className={styles.filtersRow}>
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => handleDateFromChange(e.target.value)}
            label="Desde"
            className={pageStyles.dateInput}
          />
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => handleDateToChange(e.target.value)}
            label="Hasta"
            className={pageStyles.dateInput}
          />
          <Select
            value={status}
            onChange={handleEstadoChange}
            label="Estado"
            options={[
              { value: "", label: "Todos" },
              {
                value: "active",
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
                        backgroundColor: "#34C759",
                        display: "inline-block",
                      }}
                    />
                    ACTIVA
                  </div>
                ),
              },
              {
                value: "pending",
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
                    PENDIENTE
                  </div>
                ),
              },
              {
                value: "cancelled",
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
                        backgroundColor: "#FF3B30",
                        display: "inline-block",
                      }}
                    />
                    CANCELADO
                  </div>
                ),
              },
              {
                value: "inactive",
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
                        backgroundColor: "#8E8E93",
                        display: "inline-block",
                      }}
                    />
                    FINALIZADO
                  </div>
                ),
              },
            ]}
            style={{ width: "180px" }}
            placeholder="Estado"
            truncate
          />
          {/* <Input
            placeholder="Buscar anuncios"
            value={query}
            onChange={handleQueryChange}
            className={styles.searchInput}
            icon={searchIcon}
            iconPosition="right"
            rounded="large"
          /> */}
          <Button
            onClick={clearFilters}
            variant="link"
            disabled={!status && !dateFrom && !dateTo && !query}
          >
            Limpiar filtros
          </Button>
        </div>
      </div>

      {/* Search input for mobile */}
      {/* <div className={pageStyles.noShowDesktop}>
        <Input
          placeholder="Buscar"
          value={query}
          onChange={handleQueryChange}
          className={styles.searchInput}
          icon={
            <img className={styles.searchIcon} src={searchIcon} alt="search" />
          }
          iconPosition="right"
          rounded="large"
        />
      </div> */}

      {/* Price Edit Card */}
      <PriceEditCard adminId={user.id} />

      <AdsListClient
        adminId={user.id}
        initialData={initialData}
        currentPage={currentPage}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setCurrentPage(1);
        }}
        dateFrom={dateFrom}
        dateTo={dateTo}
        status={status}
        search={debouncedQuery}
      />
    </div>
  );
};

export default GestionAnunciosPage;
