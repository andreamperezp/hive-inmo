import styles from "./NavbarDesktop.module.scss";
// Optional: export route key from layout to place trigger elsewhere if needed
import logoImage from "@/assets/brand/hive-horiz-negativo.svg";
import SearchIcon from "@/assets/search.svg?react";
import { MENU_ITEMS_ADMIN } from "@/constants/menuItems";
import { Button, ProfileModal } from "@/components";
import ConsultIcon from "@/assets/bulb.svg?react";
import { useLocation, useNavigate } from "react-router-dom";
import { getAppUrl } from "@/utils/appUrl";

const NavbarDesktop = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (itemId) => {
    if (itemId === "inicio") {
      return location.pathname === "/inicio";
    }
    if (itemId === "comunidades") {
      return location.pathname.includes("/comunidades");
    }
    return location.pathname.includes(`/${itemId}`);
  };

  const handleNavigation = (itemId) => {
    if (itemId === "gestion" || itemId === "mensajes") {
      navigate(`/${itemId}`);
    } else {
      window.location.href = `${getAppUrl()}/${itemId}`;
    }
  };

  return (
    <nav className={styles.navbar}>
      <div className={styles.leftSection}>
        <div className={styles.logoContainer}>
          <img src={logoImage} alt="hive" className={styles.logo} />
        </div>
      </div>

      <div className={styles.centerSection}>
        <div className={styles.menuItems}>
          {MENU_ITEMS_ADMIN.map((item) => {
            const IconComponent = item.icon;
            const iconClassName =
              IconComponent === ConsultIcon
                ? `${styles.menuIcon} ${styles.bulbIcon}`
                : styles.menuIcon;
            const isItemActive = isActive(item.id);
            return (
              <button
                key={item.id}
                onClick={() => handleNavigation(item.id)}
                className={`${styles.menuItem} ${
                  isItemActive ? styles.menuItemActive : ""
                }`}
              >
                <IconComponent
                  className={iconClassName}
                  preserveAspectRatio="xMidYMid meet"
                />
                <span className={styles.menuLabel}>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className={styles.rightSection}>
        <div className={styles.searchContainer}>
          <SearchIcon
            className={styles.searchIcon}
            preserveAspectRatio="xMidYMid meet"
          />
          <input
            type="text"
            placeholder="Buscar empresa o comunidad"
            className={styles.searchInput}
          />
        </div>
        <ProfileModal />
      </div>
    </nav>
  );
};

export default NavbarDesktop;
