import React, { useState, useEffect, useCallback, useRef } from "react";
import { useLocation } from "react-router";
import { useRegisterFilters } from "@/contexts/FiltersContext";
import sheetStyles from "@/components/gestion/filters/filters.module.scss";
import StatusPill from "@/components/gestion/publicaciones/StatusPill/StatusPill";
import PostDetailModal from "@/components/gestion/publicaciones/PostDetailModal/PostDetailModal";
import PostCard from "@/components/gestion/publicaciones/PostCard/PostCard";
import styles from "@/styles/pages/gestion.module.scss";
import pubStyles from "@/styles/pages/publicaciones.module.scss";
import {
  Select,
  Input,
  Pagination,
  Button,
  Dropdown,
  FilterOptionList,
  PageSkeleton,
} from "@/components/ui";
import searchIcon from "@/assets/search.svg";
import DataTable from "@/components/ui/DataTable/DataTable";
import { api } from "@/utils/api";
import { updatePostApproval } from "@/services/posts";
import dayjs from "dayjs";
import CloseIcon from "@/assets/close-circle.svg?react";

const GestionPublicacionesPage = () => {
  const { pathname } = useLocation();
  const [estado, setEstado] = useState("");
  const [query, setQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [email, setEmail] = useState("");

  // Data and pagination state
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(0);
  const isAppendingRef = useRef(false);

  // Modal state
  const [selectedPost, setSelectedPost] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Debounced search
  const [debouncedQuery, setDebouncedQuery] = useState(query);

  // Fetch posts data
  const fetchPosts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: pageSize.toString(),
        status: estado,
        dateFrom: dateFrom,
        dateTo: dateTo,
        search: debouncedQuery,
        email: email,
      });

      const response = await api.get(`/admin/posts/approval?${params}`);
      if (response.data) {
        const incoming = response.data.data || [];
        if (isAppendingRef.current) {
          setPosts((prev) => [...prev, ...incoming]);
        } else {
          setPosts(incoming);
        }

        // Handle pagination data from API response
        if (response.data.pagination) {
          setTotalItems(response.data.pagination.total || 0);
          setTotalPages(response.data.pagination.pages || 0);
          setCurrentPage(response.data.pagination.page || 1);
        } else {
          // Fallback for different API structure
          setTotalItems(response.data.total || 0);
          setTotalPages(Math.ceil((response.data.total || 0) / pageSize));
        }
      }
    } catch (error) {
      console.error("Error fetching posts:", error);
      setPosts([]);
      setTotalItems(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
      isAppendingRef.current = false;
    }
  }, [currentPage, pageSize, estado, debouncedQuery, dateFrom, dateTo, email]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 500);
    return () => clearTimeout(timer);
  }, [query]);

  // Fetch data on component mount and when filters change
  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  // Handle page change
  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  // Handle page size change
  const handlePageSizeChange = (newPageSize) => {
    setPageSize(newPageSize);
    setCurrentPage(1); // Reset to first page when page size changes
  };

  // Mobile-only: load more (append)
  const handleLoadMore = () => {
    if (currentPage < totalPages && !loading) {
      isAppendingRef.current = true;
      setCurrentPage((prev) => prev + 1);
    }
  };

  // Handle detail click
  const handleDetailClick = (postId) => {
    const post = posts.find((p) => p.id === postId);
    if (post) {
      setSelectedPost(post);
      setIsModalOpen(true);
    }
  };

  // Handle modal close
  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedPost(null);
  };

  const handleApprovePost = async (postId) => {
    await updatePostApproval(postId, { status: "approved" });
    await fetchPosts();
  };

  const handleBlockPost = async (postId) => {
    await updatePostApproval(postId, {
      status: "rejected",
      reason: "Contenido inapropiado",
    });
    await fetchPosts();
  };

  // Format date helper
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  // Handle date range changes with validation
  const handleDateFromChange = (value) => {
    setDateFrom(value);
    setCurrentPage(1); // Reset to first page when filter changes
    // If dateTo is set and dateFrom is after dateTo, clear dateTo
    if (value && dateTo && dayjs(value).isAfter(dayjs(dateTo))) {
      setDateTo("");
    }
  };

  const handleDateToChange = (value) => {
    setDateTo(value);
    setCurrentPage(1); // Reset to first page when filter changes
    // If dateFrom is set and dateTo is before dateFrom, clear dateFrom
    if (value && dateFrom && dayjs(value).isBefore(dayjs(dateFrom))) {
      setDateFrom("");
    }
  };

  // Handle estado change
  const handleEstadoChange = (value) => {
    setEstado(value);
    setCurrentPage(1); // Reset to first page when filter changes
  };

  // Handle search query change
  const handleQueryChange = (e) => {
    setQuery(e.target.value);
    setCurrentPage(1); // Reset to first page when filter changes
  };

  // Clear all filters
  const clearFilters = () => {
    setEstado("");
    setQuery("");
    setDateFrom("");
    setDateTo("");
    setEmail("");
    setCurrentPage(1);
  };
  // Register filters sheet content for this route
  const PublicacionesFilters = () => (
    <div className={sheetStyles.sheetContent}>
      <Dropdown title="Fecha">
        <div className={pubStyles.dateFilterContainer}>
          <div className={pubStyles.dateInputContainer}>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => handleDateFromChange(e.target.value)}
              placeholder="Desde"
              label="Desde"
              className={pubStyles.dateInputMobile}
            />
            {dateFrom && (
              <span
                className={pubStyles.clearButton}
                onClick={() => handleDateFromChange("")}
                aria-label="clear"
                role="button"
              >
                <CloseIcon height={15} width={15} />
              </span>
            )}
          </div>
          <div className={pubStyles.dateInputContainer}>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => handleDateToChange(e.target.value)}
              placeholder="Hasta"
              label="Hasta"
              className={pubStyles.dateInputMobile}
            />
            {dateTo && (
              <span
                className={pubStyles.clearButton}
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
            { id: "approved", label: "Activa", color: "#F5A623" },
            { id: "rejected", label: "Bloqueada", color: "#22262A" },
          ]}
          value={estado || null}
          onChange={(next) => handleEstadoChange(next ?? "")}
        />
      </Dropdown>
      <div className={sheetStyles.bottomAction}>
        <Button
          onClick={clearFilters}
          variant="link"
          disabled={!estado && !query && !dateFrom && !dateTo && !email}
        >
          Limpiar filtros
        </Button>
      </div>
    </div>
  );

  const getIsActive = useCallback(() => {
    return Boolean(estado || query || dateFrom || dateTo || email);
  }, [estado, query, dateFrom, dateTo, email]);

  useRegisterFilters(pathname, PublicacionesFilters, getIsActive);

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
      label: "Estado",
      render: (value, row) => <StatusPill status={row.approvalStatus} />,
    },
    {
      key: "name",
      label: "Nombre",
      render: (value, row) => (
        <span className={styles.name}>
          {row.author.firstName} {row.author.lastName || ""}
        </span>
      ),
    },
    {
      key: "email",
      label: "Correo",
      render: (value, row) => (
        <span className={styles.email}>{row.author.email}</span>
      ),
    },
    {
      key: "contact",
      label: "Contacto",
      render: (value, row) => (
        <span className={styles.contact}>{row.author.phone}</span>
      ),
    },
    {
      key: "sector",
      label: "Rubro",
      render: (value, row) => (
        <span className={styles.sector}>{row.author.sector || "N/A"}</span>
      ),
    },
    {
      key: "company",
      label: "Inmobiliaria",
      render: (value, row) => (
        <span className={styles.company}>{row.author.empresa || "N/A"}</span>
      ),
    },
    {
      key: "date",
      label: "Fecha",
      render: (value, row) => (
        <span className={styles.date}>{formatDate(row.created_at)}</span>
      ),
    },
    {
      key: "detail",
      label: "",
      render: (value, row) => (
        <button
          className={pubStyles.detailLink}
          onClick={() => handleDetailClick(row.id)}
          type="button"
        >
          Ver detalle
        </button>
      ),
    },
  ];
  // Show skeleton loading state
  if (loading && posts.length === 0) {
    return <PageSkeleton variant="publicaciones" />;
  }

  return (
    <div>
      <div className={styles.headerRow}>
        <div className={styles.headerTitle}>
          <h2 className={styles.titleGestion}>Publicaciones</h2>
          <p className={styles.headerDesc}>Todo lo que se publica en la red. Revisá reportes y bloqueá lo que no corresponde.</p>
        </div>
        <div className={styles.filtersRow}>
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => handleDateFromChange(e.target.value)}
            label="Desde"
            className={pubStyles.dateInput}
          />
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => handleDateToChange(e.target.value)}
            label="Hasta"
            className={pubStyles.dateInput}
          />
          <Select
            value={estado}
            onChange={handleEstadoChange}
            label="Estado"
            options={[
              { value: "", label: "Todos" },
              {
                value: "approved",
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
                    Activa
                  </div>
                ),
              },
              {
                value: "rejected",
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
                    Bloqueada
                  </div>
                ),
              },
            ]}
            style={{ width: "180px" }}
            placeholder="Estado"
            truncate
          />
          <Input
            placeholder="Buscar usuarios"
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
            disabled={!estado && !query && !dateFrom && !dateTo && !email}
          >
            Limpiar filtros
          </Button>
        </div>
      </div>

      <DataTable
        data={posts}
        columns={columns}
        loading={loading && posts.length > 0}
        className="publicaciones"
      />

      {/* Cards Grid - Visible only below 1200px */}
      <div className={pubStyles.noShowDesktop}>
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
      </div>
      <div className={pubStyles.cardsGrid}>
        {posts.length > 0
          ? posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onDetailClick={handleDetailClick}
              />
            ))
          : !loading && (
              <div className={pubStyles.noPosts}>No hay publicaciones</div>
            )}
      </div>
      {currentPage < totalPages && posts.length > 0 && (
        <div className={pubStyles.noShowDesktop}>
          <Button onClick={handleLoadMore} disabled={loading}>
            {loading ? "Cargando…" : "Cargar más"}
          </Button>
        </div>
      )}

      <div className={styles.paginationContainer}>
        <Pagination
          totalItems={totalItems}
          pageSize={pageSize}
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      </div>

      <PostDetailModal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        post={selectedPost}
        onApprove={handleApprovePost}
        onBlock={handleBlockPost}
      />
    </div>
  );
};

export default GestionPublicacionesPage;
