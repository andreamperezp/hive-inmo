import { useLocation, useNavigate } from 'react-router-dom';
import styles from './FooterMobile.module.scss';

// Import icons as React components
import HomeIcon from '@/assets/home.svg?react';
import MessageIcon from '@/assets/message.svg?react';
import ManagementIcon from '@/assets/gestiones.svg?react';
import SearchIcon from '@/assets/search.svg?react';
import { getAppUrl } from "@/utils/appUrl";
const FOOTER_ITEMS_ADMIN = [
  {
    id: 'inicio', 
    icon: HomeIcon,
    label: 'Inicio'
  },
  {
    id: 'mensajes',
    icon: MessageIcon,
    label: 'Mensajes'
  },
  {
    id: 'gestion',
    icon: ManagementIcon,
    label: 'Gestión'
  },
  {
    id: 'buscador',
    icon: SearchIcon,
    label: 'Buscar'
  },
];

const FooterMobile = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (itemId) => {
    if (itemId === 'inicio') {
      return location.pathname === '/inicio';
    }
    if (itemId === 'comunidades') {
      return location.pathname.includes('/comunidades');
    }
    return location.pathname.includes(`/${itemId}`);
  };

  const handleNavigation = (itemId) => {
    if (itemId === 'gestion' || itemId === 'mensajes') {
      // Navigate to admin pages
      navigate(`/${itemId}`);
    } else {
      // Navigate to regular pages
      window.location.href = `${getAppUrl()}/${itemId}`;
    }
  };



  return (
    <footer className={styles.footer}>
      {FOOTER_ITEMS_ADMIN.map((item) => {
        const IconComponent = item.icon;
        const isItemActive = isActive(item.id);
        
        return (
          <div
            key={item.id}
            className={`${styles.navItem} ${isItemActive ? styles.navItemActive : ''}`}
            onClick={() => handleNavigation(item.id)}
          >
            <IconComponent className={styles.icon} />
            <span className={styles.label}>{item.label}</span>
          </div>
        );
      })}
    </footer>
  );
};

export default FooterMobile;
