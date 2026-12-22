"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useProfile } from "@/contexts/ProfileContext";

/**
 * Contadores para los globitos de la barra de navegación.
 * Si algún servicio no responde, el contador queda en 0 (nunca rompe la barra).
 * @param {Array<any>} refreshKeys valores que, al cambiar, vuelven a pedir los números
 * @returns {{ network: number, messages: number, notifications: number }}
 */
export default function useNavCounts(refreshKeys = []) {
  const pathname = usePathname();
  const { profile: user } = useProfile();
  const [counts, setCounts] = useState({ network: 0, messages: 0, notifications: 0 });

  useEffect(() => {
    if (!user?.id || user?.roleKey === "super_admin") return;
    let alive = true;
    (async () => {
      const [{ getContactRequests }, { getChatRooms }, { getUnreadNotificationsCount }] =
        await Promise.all([
          import("@/actions/contacts"),
          import("@/actions/chat"),
          import("@/actions/notifications"),
        ]);
      const [network, messages, notifications] = await Promise.all([
        getContactRequests(1, 1)
          .then((r) => Number(r?.pagination?.total) || 0)
          .catch(() => 0),
        getChatRooms(1, 1, user.id)
          .then((r) => Number(r?.totalUnreadMessages) || 0)
          .catch(() => 0),
        getUnreadNotificationsCount(user.id).catch(() => 0),
      ]);
      if (alive) setCounts({ network, messages, notifications });
    })().catch(() => {});
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.roleKey, pathname, ...refreshKeys]);

  return counts;
}

/** Texto del globito: oculta el 0 y corta en 99+ */
export const badgeText = (n) => (n > 99 ? "99+" : n > 0 ? String(n) : "");
