'use client';

import { useState } from 'react';
import styles from './HamburgerMenu.module.scss';
import HamburgerIcon from '@/assets/hamburger.svg?react';
import CloseIcon from '@/assets/close.svg?react';
import { MENU_ITEMS_ADMIN } from '@/constants/menuItems';
import { useLocation, useNavigate } from 'react-router-dom';
import { getAppUrl } from "@/utils/appUrl";

const HamburgerMenu = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleNavigation = (itemId) => {
    if (itemId === 'gestion' || itemId === 'mensajes') {
      navigate(`/${itemId}`);
    } else {
      window.location.href = `${getAppUrl()}/${itemId}`;
    }
  };

  return (
    <>
      <button className={styles.menuButton} onClick={toggleMenu} >
        <HamburgerIcon className={styles.hamburgerIcon} width="27" height="27" />
      </button>

      {isMenuOpen && (
        <div className={styles.menuOverlay} onClick={toggleMenu}>
          <div className={styles.menuContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.closeButtonContainer}>
              <button className={styles.closeButton} onClick={toggleMenu}>
                <CloseIcon className={styles.closeIcon} />
              </button>
            </div>
            
            <div className={styles.menuItems}>
              {MENU_ITEMS_ADMIN.map((item) => {
                const IconComponent = item.icon;
                const isItemActive =
                  item.id === 'inicio'
                    ? location.pathname === '/inicio'
                    : location.pathname.includes(`/${item.id}`);
                  return (
                    <button onClick={() => { handleNavigation(item.id); toggleMenu(); }} key={item.id} className={`${styles.menuItem} ${isItemActive ? styles.menuItemActive : ''}`}>
                    <IconComponent className={styles.menuIcon} />
                    <span className={styles.menuLabel}>{item.label}</span>
                  </button>
                );
              })}
              {/* <Button variant="primary" rounded="small" style={{ marginTop: '20px', maxWidth: '550px', alignSelf: 'center', width: '100%'}}>
                Suscribite
              </Button> */}
            </div>
            
            </div>
        </div>
      )}
    </>
  );
};

export default HamburgerMenu;
