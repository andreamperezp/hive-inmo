import styles from "./NavbarMobile.module.scss";
import logoImage from "@/assets/brand/hive-horiz-negativo.svg";
import HamburgerMenu from "./HamburgerMenu/HamburgerMenu";
import { ProfileModal } from "@/components";
import { useNavigate } from "react-router-dom";

const NavbarMobile = () => {
  const navigate = useNavigate();

  return (
    <nav className={styles.navbar}>
      <div>
        <div className={styles.leftSection}>
          <div
            className={styles.borderRight}
            onClick={() => navigate("/inicio")}
          >
            <img src={logoImage} alt="hive" className={styles.logo} />
          </div>
        </div>
      </div>

      <div className={styles.rightSection}>
        <ProfileModal />
        <HamburgerMenu />
      </div>
    </nav>
  );
};

export default NavbarMobile;
