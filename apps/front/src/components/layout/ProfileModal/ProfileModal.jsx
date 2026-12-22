"use client";
import { useState, useRef, useEffect } from "react";
import styles from "./ProfileModal.module.scss";
import { Button, LogoutModal } from "@/components";
import { useRouter, usePathname } from "next/navigation";
import { useProfile } from "@/contexts/ProfileContext";
import {
  CONSULTORIA_ENABLED,
  USER_ADS_ENABLED,
  SUPPORT_EMAIL,
} from "@/constants/features";
import UserAvatar, { displayName } from "../UserAvatar/UserAvatar";

/**
 * Menú "Yo": avatar del usuario que abre su cuenta.
 * variant="desktop" muestra la etiqueta "Yo ▾" debajo del avatar;
 * variant="mobile" muestra solo el avatar y abre el menú hacia la izquierda.
 */
const ProfileModal = ({ isSuperAdmin, disabled = false, variant = "desktop" }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { profile: user } = useProfile();
  const isAdmin = isSuperAdmin ?? user?.roleKey === "super_admin";

  useEffect(() => {
    setIsOpen(false);
    setIsLogoutModalOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => e.key === "Escape" && setIsOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen]);

  const go = (path) => {
    setIsOpen(false);
    router.push(path);
  };

  const subtitle = user?.profile?.industry || user?.company || "";

  return (
    <div className={`${styles.profileContainer} ${styles[variant] || ""}`}>
      <button
        className={styles.profileButton}
        onClick={() => !disabled && setIsOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label="Abrir menú de tu cuenta"
        disabled={disabled}
      >
        <UserAvatar user={user} size={variant === "mobile" ? 32 : 24} showVerified />
        {variant === "desktop" && <span className={styles.triggerLabel}>Yo ▾</span>}
      </button>

      {isOpen && (
        <>
          <div className={styles.modalOverlay} onClick={() => setIsOpen(false)} />
          <div className={styles.modal} role="menu">
            <div className={styles.userInfo}>
              <UserAvatar user={user} size={48} />
              <div className={styles.userDetails}>
                <h3 className={`${styles.userName} u-wrap-anywhere`}>
                  {displayName(user)}
                </h3>
                {subtitle && <p className={styles.userOrganization}>{subtitle}</p>}
              </div>
            </div>

            <div className={styles.profileCta}>
              <Button variant="outline" style={{ width: "100%" }} onClick={() => go("/perfil")}>
                Ver mi perfil
              </Button>
            </div>

            <div className={styles.section}>
              <h4 className={styles.sectionTitle}>Cuenta</h4>
              <button className={styles.menuItem} role="menuitem" onClick={() => go("/configuracion")}>
                Ajustes y privacidad
              </button>
              {USER_ADS_ENABLED && (
                <button className={styles.menuItem} role="menuitem" onClick={() => go("/anuncios")}>
                  Anuncios
                </button>
              )}
            </div>

            {!isAdmin && (
              <div className={styles.section}>
                <button className={styles.menuItem} role="menuitem" onClick={() => go("/red/ampliar-red")}>
                  Ampliar mi red
                </button>
                {CONSULTORIA_ENABLED ? (
                  <button className={styles.menuItem} role="menuitem" onClick={() => go("/consultoria")}>
                    Negocios hive
                  </button>
                ) : (
                  <div className={`${styles.menuItem} ${styles.menuItemDisabled}`} aria-disabled="true">
                    Negocios hive <span className={styles.soon}>Próximamente</span>
                  </div>
                )}
                {SUPPORT_EMAIL && (
                  <a className={styles.menuItem} role="menuitem" href={`mailto:${SUPPORT_EMAIL}`}>
                    Ayuda
                  </a>
                )}
              </div>
            )}

            <div className={styles.section}>
              <button
                className={`${styles.menuItem} ${styles.logoutButton}`}
                role="menuitem"
                onClick={() => {
                  setIsLogoutModalOpen(true);
                  setIsOpen(false);
                }}
              >
                Cerrar sesión
              </button>
            </div>
          </div>
        </>
      )}

      <LogoutModal isOpen={isLogoutModalOpen} onClose={() => setIsLogoutModalOpen(false)} />
    </div>
  );
};

export default ProfileModal;
