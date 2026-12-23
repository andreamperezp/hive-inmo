import React from "react";
import notificationItemStyles from "@/components/notificaciones/LoadMoreNotifications/LoadMoreNotifications.module.scss";
import { getMyProfile } from "@/actions";
import { getNotifications } from "@/actions/notifications";
import { NotificationItem, UserProfile } from "@/components";
import styles from "@/styles/pages/notificaciones.module.scss";
import Link from "next/link";
import SectionError from "@/components/ui/SectionError/SectionError";

import LoadMoreNotifications from "@/components/notificaciones/LoadMoreNotifications/LoadMoreNotifications";

export const revalidate = 0;

async function fetchMore(page) {
  "use server";
  const me = await getMyProfile();
  const res = await getNotifications({ userId: me.id, page, limit: 10 });
  return res;
}

export default async function NotificationsPage() {
  const me = await getMyProfile();
  // Si el servicio de notificaciones no responde, solo esta sección muestra el error
  let first = null;
  let loadFailed = false;
  try {
    first = await getNotifications({ userId: me.id, page: 1, limit: 10 });
  } catch (error) {
    console.error("No se pudieron cargar las notificaciones:", error?.message || error);
    loadFailed = true;
  }

  return (
    <div className={styles.container + " container-padding"}>
      <div className={styles.leftSidebar}>
        <UserProfile showContacts />
        <div className={styles.settingsCard}>
          <h4>Gestiona tus notificaciones</h4>
          <Link
            href="/notificaciones/configuracion"
            className={styles.settingsLink}
          >
            Ver configuración
          </Link>
        </div>
      </div>

      <div className={styles.mainContent}>
        <h1 className={styles.mobileTitle}>Notificaciones</h1>
        {loadFailed ? (
          <SectionError title="No pudimos traer tus notificaciones" />
        ) : (
          <LoadMoreNotifications
            initialItems={first?.data || []}
            initialPage={first?.pagination?.page || 1}
            totalPages={first?.pagination?.pages || 0}
            onFetchMore={fetchMore}
            listClassName={notificationItemStyles.list}
            ItemComponent={NotificationItem}
          />
        )}
      </div>
    </div>
  );
}
