'use client'
import { useState, useRef, useEffect } from 'react';
import styles from './ProfileModal.module.scss';
import ProfileIcon from '@/assets/profile.svg?react';
import { Button, LogoutModal } from '@/components';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

const ProfileModal = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const modalRef = useRef(null);
  const location = useLocation();
  const { user } = useAuth();
  const toggleModal = () => {
    setIsOpen(!isOpen);
  };

  const closeModal = () => {
    setIsOpen(false);
  };

  const openLogoutModal = () => {
    setIsLogoutModalOpen(true);
    setIsOpen(false); // Close profile modal when opening logout modal
  };

  const closeLogoutModal = () => {
    setIsLogoutModalOpen(false);
  }; 

  useEffect(() => {
    // Close on route change
    setIsOpen(false);
    setIsLogoutModalOpen(false);
  }, [location.pathname]);


  return (
    <div className={styles.profileContainer} ref={modalRef}>
      <button 
        className={styles.profileButton}
        onClick={toggleModal} 
      >
        <ProfileIcon 
          className={styles.profileIcon} 
          preserveAspectRatio="xMidYMid meet" 
        />
      </button>

      {isOpen && (
        <>
          <div className={styles.modalOverlay} onClick={closeModal} />
          <div className={styles.modal}>
            <div className={styles.userInfo}>
              <div className={styles.avatarContainer}>
                <div className={styles.avatar}>
                  <img 
                    src={user?.avatarUrl || "/vite.svg"} 
                    alt="Avatar" 
                    className={styles.avatarImage} 
                  />
                </div>
              </div>
              <div className={styles.userDetails}>
                <h3 className={`${styles.userName} u-wrap-anywhere`}>{[user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'Usuario'}</h3>
                <p className={styles.userOrganization}>
                  {user?.profile?.industry || user?.company || ''}
                </p>
              </div>
            </div>

            <Button 
              variant="outline" 
              style={{ width: '100%' }}
              onClick={() => window.location.href = `${import.meta.env.VITE_APP_URL}/perfil`}
            >
              Ver perfil
            </Button>

            <div className={styles.divider} />
            <div className={styles.menuSection}>
              <h4 className={styles.sectionTitle}>Cuenta</h4>
              <div className={styles.menuItems}>
                <button onClick={() => window.location.href = `${import.meta.env.VITE_APP_URL}/configuracion`} className={styles.menuItem}>Ajustes</button>
                <button onClick={() => window.location.href = `${import.meta.env.VITE_APP_URL}/anuncios`} className={styles.menuItem}>Anuncios</button>
                {/* <button onClick={() => window.location.href = `${import.meta.env.VITE_APP_URL}/ayuda`} className={styles.menuItem}>Ayuda</button> */}
              </div>
            </div>

            <div className={styles.divider} />

            <button className={styles.logoutButton} onClick={openLogoutModal}>
              Cerrar sesión
            </button>
          </div>
        </>
      )}
      
      <LogoutModal 
        isOpen={isLogoutModalOpen}
        onClose={closeLogoutModal}
      />
    </div>
  );
};

export default ProfileModal;
