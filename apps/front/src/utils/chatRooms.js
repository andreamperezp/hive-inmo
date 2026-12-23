// Utilidades compartidas para la lista única de conversaciones
// (chat flotante y página Mensajes).

export const SUPPORT_ROLE = "super_admin";

export const ROLE_LABELS = {
  persona: "Persona",
  empresa: "Inmobiliaria",
  parque_industrial: "Inmobiliaria",
};

export const isSupportChat = (chat) => chat?.withUser?.role === SUPPORT_ROLE;

// Soporte fijo arriba; el resto mantiene el orden por actividad reciente.
export const sortRoomsWithSupportFirst = (rooms = []) => {
  const support = rooms.filter(isSupportChat);
  const others = rooms.filter((r) => !isSupportChat(r));
  return [...support, ...others];
};

const normalize = (text = "") =>
  text
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

export const filterRooms = (rooms = [], { query = "", onlyUnread = false }) => {
  const q = normalize(query.trim());
  return rooms.filter((room) => {
    if (onlyUnread && !(room.unreadMessages > 0)) return false;
    if (q && !normalize(room.withUser?.name).includes(q)) return false;
    return true;
  });
};

export const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
