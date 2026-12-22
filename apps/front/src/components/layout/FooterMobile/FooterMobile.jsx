"use client";
import { useEffect, useState, useRef } from "react";
import styles from "./FooterMobile.module.scss";
import { usePathname, useParams } from "next/navigation";
import HomeIcon from "@/assets/home.svg";
import MessageIcon from "@/assets/message-simple.svg";
import CommunityIcon from "@/assets/community.svg";
import UsersIcon from "@/assets/users.svg";
import NotificationIcon from "@/assets/notification.svg";
import PlusIcon from "@/assets/plus.svg";
import NavBadge from "../NavBadge/NavBadge";
import useNavCounts from "@/hooks/useNavCounts";
import { useNotificationState } from "@/hooks/useNotificationState";
import ManagementIcon from "@/assets/gestiones.svg";
import PostForm from "@/components/feed/PostForm/PostForm";
import AdForm from "@/components/ads/AdForm/AdForm";
import InputMobile from "@/components/search/inputMobile/inputMobile";
import RecommendationSearch from "@/components/search/RecommendationSearch/RecommendationSearch";
import RecentSearches from "@/components/search/RecentSearches/RecentSearches";
import { createPost } from "@/actions";
import { usePosts } from "@/contexts/PostsContext";
import Link from "next/link";
import { useSearch, useFooterMenu } from "@/contexts";
import ArrowRightIcon from "@/assets/arrow-right.svg";
import { useProfile } from "@/contexts/ProfileContext";
import { USER_ADS_ENABLED } from "@/constants/features";
import { getAdminUrl } from "@/utils/adminUrl";

// Barra inferior: lo que más se usa queda al alcance del pulgar.
// "Publicar" va en el centro (ver render).
const FOOTER_ITEMS = [
  { id: "inicio", href: "/inicio", icon: HomeIcon, label: "Inicio" },
  { id: "red", href: "/red", icon: UsersIcon, label: "Mi red", countKey: "network", countLabel: "solicitudes de contacto" },
  { id: "publicar" },
  { id: "comunidades", href: "/comunidades", icon: CommunityIcon, label: "Comunidades" },
  { id: "notificaciones", href: "/notificaciones", icon: NotificationIcon, label: "Avisos", countKey: "notifications", countLabel: "notificaciones sin leer" },
];

const FOOTER_ITEMS_ADMIN = [
  { id: "inicio", href: "/inicio", icon: HomeIcon, label: "Inicio" },
  { id: "mensajes", external: true, icon: MessageIcon, label: "Mensajes" },
  { id: "publicar" },
  { id: "comunidades", href: "/comunidades", icon: CommunityIcon, label: "Comunidades" },
  { id: "gestion", external: true, icon: ManagementIcon, label: "Gestión" },
];

const FooterMobile = ({ isSuperAdmin }) => {
  const pathname = usePathname();
  const params = useParams();
  const communityId = params.communityId;
  const { profile: user } = useProfile();
  const {
    addPost,
    isPostFormOpen,
    setIsPostFormOpen,
    communityMembershipStatus,
  } = usePosts();
  const { setOpenSearchModal } = useSearch();
  const { setCloseFooterMenu } = useFooterMenu();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAdFormOpen, setIsAdFormOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchInputValue, setSearchInputValue] = useState("");
  const floatingMenuRef = useRef(null);
  const { notifIconKey } = useNotificationState();
  const counts = useNavCounts([notifIconKey]);

  // Register the search modal opening function with the context
  useEffect(() => {
    setOpenSearchModal(() => {
      if (!isSearchOpen) {
        setIsSearchOpen(true);
        // Focus and select the input after opening
        setTimeout(() => {
          const input = document.querySelector("[data-search-input]");
          if (input) {
            input.focus();
            input.select();
          }
        }, 100);
      }
    });
  }, [isSearchOpen, setOpenSearchModal]);

  // Register the close footer menu function with the context
  useEffect(() => {
    setCloseFooterMenu(() => {
      setIsMenuOpen(false);
    });
  }, [setCloseFooterMenu]);

  // Close floating menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        isMenuOpen &&
        floatingMenuRef.current &&
        !floatingMenuRef.current.contains(event.target)
      ) {
        setIsMenuOpen(false);
      }
    };

    if (isMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isMenuOpen]);

  const isActive = (itemId) => {
    if (itemId === "inicio") {
      return pathname === "/inicio";
    }
    if (itemId === "comunidades") {
      return !!communityId || pathname.includes("/comunidades"); // Activo si hay un ID de comunidad
    }
    return pathname.includes(`/${itemId}`);
  };

  const isCommunityPage = !!communityId;
  const isJoined =
    communityMembershipStatus?.status === "approved" ||
    communityMembershipStatus?.status === "creator";

  // En una comunidad solo puede publicar quien es miembro con permiso
  const canPublish = !isCommunityPage || (isJoined && communityMembershipStatus?.canPost);

  const handleCreatePost = async (postData) => {
    try {
      const result = await createPost(postData);
      if (result?.blocked) {
        throw new Error("You are blocked from this community");
      }
      if (result?.redirectTo) {
        window.location.href = result.redirectTo;
        return;
      }
      const newPost = result?.data || result;
      addPost(newPost);
      setIsPostFormOpen(false);
      setIsMenuOpen(false);
    } catch (error) {
      console.error("Error creating post:", error);
      if (error?.redirectTo) {
        window.location.href = error.redirectTo;
        return;
      }
      throw error;
    }
  };

  const handlePostClick = () => {
    setIsPostFormOpen(true);
    setIsMenuOpen(false);
  };

  const handleFloatingButtonClick = () => {
    // Si estamos en una página de comunidad, abrir directamente el formulario de posts
    // Sin anuncios de usuarios solo queda "Crear publicación": abrirla directo
    if (isCommunityPage || !USER_ADS_ENABLED) {
      setIsPostFormOpen(true);
    } else {
      // En otras páginas, mostrar el menú
      setIsMenuOpen(!isMenuOpen);
    }
  };

  const handleAdClick = () => {
    setIsAdFormOpen(true);
    setIsMenuOpen(false);
  };

  const handleLinkClick = () => {
    setIsMenuOpen(false);
  };

  const handleSearchClick = () => {
    const next = !isSearchOpen;
    setIsSearchOpen(next);
    setIsMenuOpen(false);
    // RecentSearches refreshes on open
  };

  const handleSearchSubmit = (searchValue, recommendation = null) => {
    const value = String(searchValue || "").trim();
    if (!value) {
      setIsSearchOpen(false);
      return;
    }

    // Guardar en historial de búsquedas (label + url)
    try {
      const raw =
        typeof window !== "undefined"
          ? window.localStorage.getItem("searchHistory")
          : null;
      const current = raw ? JSON.parse(raw) : [];
      const url = recommendation
        ? `/buscar?keyword=${encodeURIComponent(
          value
        )}&type=${encodeURIComponent(
          recommendation.type
        )}&ref=${encodeURIComponent(recommendation.id)}`
        : `/buscar?keyword=${encodeURIComponent(value)}`;
      const entry = { label: value, url };
      const normalized = Array.isArray(current)
        ? current
          .map((it) => {
            if (typeof it === "string") {
              return {
                label: it,
                url: `/buscar?keyword=${encodeURIComponent(it)}`,
              };
            }
            if (it && typeof it === "object" && it.label && it.url) return it;
            return null;
          })
          .filter(Boolean)
        : [];
      const withoutDup = normalized.filter((it) => it.url !== entry.url);
      const updated = [entry, ...withoutDup].slice(0, 10);
      if (typeof window !== "undefined") {
        window.localStorage.setItem("searchHistory", JSON.stringify(updated));
      }
    } catch { }

    setIsSearchOpen(false);
    setSearchInputValue("");

    // Aquí puedes manejar la navegación o lógica específica según el tipo de recomendación
    if (recommendation) {
      // Navegar según el tipo: company, community, group, etc.
      switch (recommendation.type) {
        case "company":
          // Navegar a perfil de empresa
          break;
        case "community":
          // Navegar a comunidad
          break;
        case "group":
          // Navegar a grupo
          break;
        default:
          // Búsqueda general
          break;
      }
    }

    // trigger actual search here if needed
  };

  const handleSearchInputChange = (value) => {
    setSearchInputValue(value);
  };

  // removal handled inside RecentSearches

  return (
    <>
      {/* Search Overlay */}
      {isSearchOpen && (
        <div className={styles.searchOverlay}>
          <ArrowRightIcon
            className={styles.arrowRightIcon}
            preserveAspectRatio="xMidYMid meet"
            onClick={() => setIsSearchOpen(false)}
          />
          <div className={styles.searchContainer}>
            <InputMobile
              placeholder="Buscar empresa o comunidad"
              onSearch={handleSearchSubmit}
              onInputChange={handleSearchInputChange}
              onClose={() => setIsSearchOpen(false)}
              value={searchInputValue}
            />
          </div>
        </div>
      )}
      {isSearchOpen && !searchInputValue && (
        <RecentSearches
          isOpen={true}
          placement="bottom"
          onClose={() => setIsSearchOpen(false)}
          onSelect={handleSearchSubmit}
          title="Últimas búsquedas"
        />
      )}
      {isSearchOpen && searchInputValue && (
        <RecommendationSearch
          isOpen={true}
          placement="bottom"
          onClose={() => setIsSearchOpen(false)}
          onSelect={handleSearchSubmit}
          searchQuery={searchInputValue}
          title="Resultados de búsqueda"
        />
      )}

      <footer className={styles.footer} ref={floatingMenuRef}>
        <nav className={styles.nav} aria-label="Navegación principal">
          {(isSuperAdmin ?? user?.roleKey === "super_admin" ? FOOTER_ITEMS_ADMIN : FOOTER_ITEMS).map((item) => {
            if (item.id === "publicar") {
              return (
                <button
                  key="publicar"
                  type="button"
                  className={styles.navItem}
                  onClick={handleFloatingButtonClick}
                  disabled={!canPublish || isSearchOpen}
                  aria-label="Crear publicación"
                >
                  <span className={styles.iconWrap}>
                    <span className={styles.publish}>
                      <PlusIcon className={styles.publishIcon} aria-hidden="true" />
                    </span>
                  </span>
                  <span className={styles.label}>Publicar</span>
                </button>
              );
            }
            const IconComponent = item.icon;
            const isItemActive = isActive(item.id);
            const href = item.external ? `${getAdminUrl()}/${item.id}` : item.href;
            return (
              <Link
                href={href}
                key={item.id}
                className={`${styles.navItem} ${isItemActive ? styles.navItemActive : ""}`}
                aria-current={isItemActive ? "page" : undefined}
                onClick={handleLinkClick}
              >
                <span className={styles.iconWrap}>
                  <IconComponent className={styles.icon} aria-hidden="true" />
                  {item.countKey && <NavBadge count={counts[item.countKey]} label={item.countLabel} />}
                </span>
                <span className={styles.label}>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        {/* Menú de "Publicar" cuando hay más de una opción (anuncios de usuarios activos) */}
        {isMenuOpen && (
          <div className={styles.floatingMenu}>
            <button className={styles.menuOption} onClick={handlePostClick}>
              Crear publicación
            </button>
            {USER_ADS_ENABLED && (
              <button className={styles.menuOption} onClick={handleAdClick}>
                Crear anuncio
              </button>
            )}
          </div>
        )}
      </footer>

      {/* Modals - Solo mostrar PostForm si NO estamos en una página de comunidad */}
      {!isCommunityPage && (
        <PostForm
          isOpen={isPostFormOpen}
          onClose={() => setIsPostFormOpen(false)}
          onSubmit={handleCreatePost}
        />
      )}

      {USER_ADS_ENABLED && (
        <AdForm isOpen={isAdFormOpen} onClose={() => setIsAdFormOpen(false)} />
      )}
    </>
  );
};

export default FooterMobile;
