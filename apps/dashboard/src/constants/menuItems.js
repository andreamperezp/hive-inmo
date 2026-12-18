import HomeIcon from '@/assets/home.svg?react';
import UsersIcon from '@/assets/users.svg?react';
import MessageIcon from '@/assets/message-simple.svg?react';
import CommunityIcon from '@/assets/community.svg?react';
import NotificationIcon from '@/assets/notification.svg?react';
import ManagementIcon from '@/assets/gestiones.svg?react';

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
