import HomeIcon from '@/assets/home.svg';
import UsersIcon from '@/assets/users.svg';
import MessageIcon from '@/assets/message-simple.svg';
import CommunityIcon from '@/assets/community.svg';
import ConsultIcon from '@/assets/bulb.svg';
import NotificationIcon from '@/assets/notification.svg';
import ManagementIcon from '@/assets/gestiones.svg';
import { CONSULTORIA_ENABLED } from '@/constants/features';

const ALL_MENU_ITEMS = [
  { id: 'inicio', icon: HomeIcon, label: 'Inicio' },
  { id: 'red', icon: UsersIcon, label: 'Mi red', countKey: 'network', countLabel: 'solicitudes de contacto' },
  { id: 'comunidades', icon: CommunityIcon, label: 'Comunidades' },
  { id: 'consultoria', icon: ConsultIcon, label: 'Negocios hive' },
  { id: 'mensajes', icon: MessageIcon, label: 'Mensajes', countKey: 'messages', countLabel: 'mensajes sin leer' },
  { id: 'notificaciones', icon: NotificationIcon, label: 'Notificaciones', countKey: 'notifications', countLabel: 'notificaciones sin leer' }
];

// Ítems ocultos por interruptor (ver constants/features.js)
export const MENU_ITEMS = ALL_MENU_ITEMS.filter(
  (item) => item.id !== 'consultoria' || CONSULTORIA_ENABLED
);

export const MENU_ITEMS_ADMIN = [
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
    id: 'comunidades',
    icon: CommunityIcon,
    label: 'Comunidades'
  },
  {
    id: 'gestion',
    icon: ManagementIcon,
    label: 'Gestión'
  },
  // {
  //   id: 'notificaciones',
  //   icon: NotificationIcon,
  //   label: 'Notificaciones'
  // }
];
