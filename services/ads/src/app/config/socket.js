// Mapa de usuarios conectados (userId -> socket.id)
const connectedClients = new Map();

// Mapa de salas de anuncios activos (adId -> Set de socket.ids)
const activeAdRooms = new Map();

export { connectedClients, activeAdRooms };
