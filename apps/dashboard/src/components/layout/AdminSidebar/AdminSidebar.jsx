import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { getAccountsForReview } from "@/services/accountReview";
import { getEndingSoonCount } from "@/services/hiveAds";
import { getAppUrl } from "@/utils/appUrl";
import { PAYMENTS_ENABLED } from "@/constants/features";
import LogoutModal from "../LogoutModal/LogoutModal";
import logo from "@/assets/brand/hive-horiz-negativo.svg";
import styles from "./AdminSidebar.module.scss";

const Icon = ({ d }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);

const ITEMS = [
  { to: "/gestion/aprobaciones", label: "Aprobaciones", badge: "pending", icon: <path d="M5 12.5l4 4 10-10" /> },
  {
    to: "/gestion/publicaciones",
    label: "Publicaciones",
    icon: (
      <>
        <rect x="4" y="4" width="16" height="16" rx="3" />
        <path d="M8 9h8M8 13h8M8 17h5" />
      </>
    ),
  },
  {
    to: "/gestion/anuncios",
    badge: "ending",
    label: "Anuncios",
    icon: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="3" />
        <path d="M7 15l3-4 3 3 2-2 2 3" />
      </>
    ),
  },
  ...(PAYMENTS_ENABLED
    ? [{ to: "/gestion/planes", label: "Planes y pagos", icon: <path d="M3 7h18v10H3zM3 11h18" /> }]
    : []),
  {
    to: "/gestion/usuarios",
    label: "Usuarios",
    icon: (
      <>
        <circle cx="9" cy="8" r="3.5" />
        <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4.5a3.5 3.5 0 010 7M21 20c0-2.6-1.6-4.8-4-5.6" />
      </>
    ),
  },
  { to: "/mensajes", label: "Mensajes", icon: <path d="M4 5h16v11H8l-4 4z" /> },
];

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("") || "H";

const AdminSidebar = () => {
  const { user } = useAuth();
  const location = useLocation();
  const [pending, setPending] = useState(0);
  const [ending, setEnding] = useState(0);
  const [open, setOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  // Número de cuentas por aprobar; se actualiza al cambiar de sección
  useEffect(() => {
    let alive = true;
    getAccountsForReview({ status: "pending", limit: 1 })
      .then((res) => alive && setPending(res?.counts?.pending || 0))
      .catch(() => {});
    // Anuncios que terminan en los próximos días
    getEndingSoonCount()
      .then((n) => alive && setEnding(n))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [location.pathname]);

  useEffect(() => setOpen(false), [location.pathname]);

  const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.name || "Equipo hive";

  return (
    <>
      <header className={styles.mobileBar}>
        <img src={logo} alt="hive" height={24} />
        <span className={styles.tag}>Panel</span>
        <button
          type="button"
          className={styles.menuBtn}
          aria-label={open ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <Icon d={open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />} />
        </button>
      </header>
      {open && <div className={styles.backdrop} onClick={() => setOpen(false)} />}

      <aside className={`${styles.sidebar} ${open ? styles.open : ""}`}>
        <div className={styles.brand}>
          <img src={logo} alt="hive" height={26} />
          <span className={styles.tag}>Panel</span>
        </div>

        <p className={styles.section}>Gestión</p>
        <nav className={styles.nav}>
          {ITEMS.map((it) => (
            <NavLink key={it.to} to={it.to} className={({ isActive }) => `${styles.link} ${isActive ? styles.active : ""}`}>
              <Icon d={it.icon} />
              {it.label}
              {it.badge === "pending" && pending > 0 && <b className={styles.badge}>{pending}</b>}
              {it.badge === "ending" && ending > 0 && (
                <b className={styles.badge} title="Anuncios por terminar">
                  {ending}
                </b>
              )}
            </NavLink>
          ))}
        </nav>

        <div className={styles.bottom}>
          <a className={styles.link} href={getAppUrl()} target="_blank" rel="noopener noreferrer">
            <Icon d={<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" />} />
            Ir a la web
          </a>
          <div className={styles.me}>
            <div className={styles.avatar}>{initials(name)}</div>
            <div className={styles.meText}>
              <span>{name}</span>
              <small>{user?.email}</small>
            </div>
            <button type="button" className={styles.logout} onClick={() => setLogoutOpen(true)} aria-label="Cerrar sesión" title="Cerrar sesión">
              <Icon d={<path d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 16l-4-4 4-4M6 12h10" />} />
            </button>
          </div>
        </div>
      </aside>
      <LogoutModal isOpen={logoutOpen} onClose={() => setLogoutOpen(false)} />
    </>
  );
};

export default AdminSidebar;
