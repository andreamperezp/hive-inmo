"use client";
import React, { useState, useEffect, useCallback, useRef } from "react";
import PaymentPill from "../PaymentPill/PaymentPill";
import AdCard from "../AdCard/AdCard";
import AdDetailModal from "../AdDetailModal/AdDetailModal";
import { DataTable, Pagination, Button } from "@/components/ui";
import styles from "./AdsListClient.module.scss";
import pubStyles from "./AdsListClient.ads.module.scss";
import pageStyles from "@/styles/pages/gestion.module.scss";
import { getAdminAds } from "@/services/ads";
import dayjs from "dayjs";

/**
 * @param {{
 *   adminId: string;
 *   initialData?: { ads?: any[]; pagination?: any; total?: number };
 *   currentPage?: number;
 *   pageSize?: number;
 *   onPageChange?: (page: number) => void;
 *   onPageSizeChange?: (size: number) => void;
 *   dateFrom?: string;
 *   dateTo?: string;
 *   status?: string;
 *   search?: string;
 * }}
 */
export default function AdsListClient({
  adminId,
  initialData,
  currentPage = 1,
  pageSize = 10,
  onPageChange,
  onPageSizeChange,
  dateFrom,
  dateTo,
  status,
  search,
}) {
  const [ads, setAds] = useState(initialData?.ads || []);
  const [loading, setLoading] = useState(false);
  const [totalItems, setTotalItems] = useState(
    initialData?.pagination?.total || initialData?.total || 0
  );
  const [totalPages, setTotalPages] = useState(0);
  const [selectedAd, setSelectedAd] = useState(null);
  const [internalPage, setInternalPage] = useState(currentPage);
  const isAppendingRef = useRef(false);

  // Fetch ads data
  const fetchAds = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getAdminAds({
        adminId,
        page: currentPage,
        limit: pageSize,
        dateFrom,
        dateTo,
        status,
        search,
      });
      if (response) {
        const incoming = response.ads || [];
        if (isAppendingRef.current) {
          setAds((prev) => [...prev, ...incoming]);
        } else {
          setAds(incoming);
        }
        // Handle pagination data from API response
        if (response.pagination) {
          setTotalItems(response.pagination.total || 0);
          setTotalPages(response.pagination.pages || 0);
        } else if (response.total !== undefined) {
          setTotalItems(response.total || 0);
          setTotalPages(Math.ceil((response.total || 0) / pageSize));
        } else {
          // Fallback: calculate from ads array length
          setTotalItems(response.ads?.length || 0);
          setTotalPages(Math.ceil((response.ads?.length || 0) / pageSize));
        }
      }
    } catch (error) {
      console.error("Error fetching ads:", error);
      setAds([]);
      setTotalItems(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
      isAppendingRef.current = false;
    }
  }, [adminId, currentPage, pageSize, dateFrom, dateTo, status, search]);

  // Fetch data when pagination changes
  useEffect(() => {
    fetchAds();
  }, [fetchAds]);

  // Initialize from initialData if available (only on mount or when filters change, not on append)
  useEffect(() => {
    if (initialData && !isAppendingRef.current) {
      setAds(initialData.ads || []);
      setInternalPage(currentPage);
      if (initialData.pagination) {
        setTotalItems(initialData.pagination.total || 0);
        setTotalPages(initialData.pagination.pages || 0);
      } else if (initialData.total !== undefined) {
        setTotalItems(initialData.total || 0);
        setTotalPages(Math.ceil((initialData.total || 0) / pageSize));
      }
    }
  }, [initialData, pageSize, currentPage]);

  // Format date helper
  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return dayjs(dateString).format("DD/MM/YYYY");
  };

  // Format currency helper
  const formatCurrency = (amount) => {
    if (typeof amount !== "number") return "-";
    return new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: "ARS",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Resolve total price from ad object
  const resolveTotalPrice = (ad) => {
    const parseAmount = (value) => {
      if (typeof value === "number") return value;
      if (typeof value === "string") {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : null;
      }
      return null;
    };

    const fromTotalPrice = parseAmount(ad.totalPrice);
    if (fromTotalPrice !== null) return fromTotalPrice;

    const fromPricingTotalPrice = parseAmount(ad?.pricing?.totalPrice);
    if (fromPricingTotalPrice !== null) return fromPricingTotalPrice;

    const fromPaymentAmount = parseAmount(ad.paymentAmount);
    if (fromPaymentAmount !== null) return fromPaymentAmount;

    const fromPaymentNestedAmount = parseAmount(ad?.payment?.amount);
    if (fromPaymentNestedAmount !== null) return fromPaymentNestedAmount;

    return null;
  };

  // Handle detail click
  const handleDetailClick = (adId) => {
    const ad = ads.find((a) => a.id === adId);
    if (ad) {
      setSelectedAd(ad);
    }
  };

  // Handle modal close
  const handleCloseModal = () => {
    setSelectedAd(null);
  };

  // Handle ad pause
  const handleAdPause = (pausedAd) => {
    setAds((prevAds) =>
      prevAds.map((ad) =>
        ad.id === pausedAd.id
          ? { ...ad, status: "cancelled", isPaused: false }
          : ad
      )
    );
  };

  // Mobile-only: load more (append)
  const handleLoadMore = async () => {
    if (internalPage < totalPages && !loading) {
      isAppendingRef.current = true;
      const nextPage = internalPage + 1;
      setLoading(true);
      try {
        const response = await getAdminAds({
          adminId,
          page: nextPage,
          limit: pageSize,
          dateFrom,
          dateTo,
          status,
          search,
        });
        if (response) {
          const incoming = response.ads || [];
          setAds((prev) => [...prev, ...incoming]);
          setInternalPage(nextPage);
          // Update pagination if needed
          if (response.pagination) {
            setTotalItems(response.pagination.total || 0);
            setTotalPages(response.pagination.pages || 0);
          }
          // Don't notify parent - we're appending, not changing page
        }
      } catch (error) {
        console.error("Error loading more ads:", error);
      } finally {
        setLoading(false);
        isAppendingRef.current = false;
      }
    }
  };

  // Helper to get status text
  const getStatusText = (status, isPaused, paymentStatus, endDate) => {
    if (status === "cancelled") return "CANCELADO";
    if (isPaused) return "PAUSADA";
    
    // Check if the ad has expired (past end date)
    if (endDate && dayjs(endDate).isBefore(dayjs(), 'day')) {
      return "FINALIZADO";
    }
    
    // If status is active but payment is pending, show as pending
    if (status === "active" && paymentStatus === "pending") {
      return "PENDIENTE";
    }
    
    if (status === "active") return "ACTIVA";
    if (status === "pending") return "PENDIENTE";
    if (status === "inactive") return "FINALIZADO";
    return "FINALIZADO";
  };

  // Define columns with custom renderers
  const columns = [
    {
      key: "id",
      label: "ID",
      render: (value, row) => (
        <span className={styles.id}>#{row.id.slice(-5)}</span>
      ),
    },
    {
      key: "status",
      label: "ESTADO",
      render: (value, row) => (
        <span className={styles.statusText}>
          {getStatusText(row.status, row.isPaused, row.paymentStatus, row.duration?.endDate)}
        </span>
      ),
    },
    {
      key: "startDate",
      label: "DESDE",
      render: (value, row) => (
        <span className={styles.date}>
          {formatDate(row.duration?.startDate)}
        </span>
      ),
    },
    {
      key: "endDate",
      label: "HASTA",
      render: (value, row) => (
        <span className={styles.date}>{formatDate(row.duration?.endDate)}</span>
      ),
    },
    {
      key: "paymentStatus",
      label: "PAGO",
      render: (value, row) => <PaymentPill status={row.paymentStatus} />,
    },
    {
      key: "totalPrice",
      label: "PRECIO",
      render: (value, row) => {
        const totalPrice = resolveTotalPrice(row);
        return (
          <span className={styles.price}>
            {totalPrice !== null ? formatCurrency(totalPrice) : "-"}
          </span>
        );
      },
    },
    {
      key: "detail",
      label: "DETALLE",
      render: (value, row) => (
        <button
          className={pubStyles.detailLink}
          onClick={() => handleDetailClick(row.id)}
          type="button"
        >
          VER ANUNCIO
        </button>
      ),
    },
  ];

  // Show loading state
  if (loading && ads.length === 0) {
    return (
      <div className={styles.loading}>
        <div className={styles.loadingSpinner}>
          <div className={styles.spinner}></div>
          <span>Cargando...</span>
        </div>
      </div>
    );
  }

  // Show empty state
  if (!loading && ads.length === 0) {
    return (
      <div className={styles.emptyState}>
        <p className={styles.emptyMessage} style={{ color: "#22262A" }}>
          NO HAY ANUNCIOS DISPONIBLES
        </p>
      </div>
    );
  }

  return (
    <>
      <div className={styles.tableWrapper}>
        <DataTable
          data={ads}
          columns={columns}
          loading={loading && ads.length > 0}
        />

        {/* Cards Grid - Visible only below 1200px */}
        <div className={pubStyles.cardsGrid}>
          {ads.length > 0
            ? ads.map((ad) => (
              <AdCard key={ad.id} ad={ad} onDetailClick={handleDetailClick} />
            ))
            : null}
        </div>
      </div>

      {internalPage < totalPages && ads.length > 0 && (
        <div className={pubStyles.noShowDesktop}>
          <Button onClick={handleLoadMore} disabled={loading}>
            {loading ? "Cargando…" : "Cargar más"}
          </Button>
        </div>
      )}

      {totalItems > 0 && (
        <div className={pageStyles.paginationContainer}>
          <Pagination
            totalItems={totalItems}
            pageSize={pageSize}
            currentPage={currentPage}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
            itemName="Anuncios"
          />
        </div>
      )}

      {selectedAd && (
        <AdDetailModal
          ad={selectedAd}
          onClose={handleCloseModal}
          onPause={handleAdPause}
          clientId={adminId}
        />
      )}
    </>
  );
}
