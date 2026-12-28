"use client"

import { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";

// Create context
const SocketContext = createContext(null);

// Context Provider
export const SocketProvider = ({ children }) => {
    const [socket, setSocket] = useState(null);
  
    useEffect(() => {
      // Evita crear múltiples conexiones si ya existe una
      if (socket) return;
  
      const socketUrl = import.meta.env.VITE_MICROSERVICE_CHAT_NOTIFICATION_SOCKET_URL
        || (import.meta.env.DEV ? "http://localhost:4001" : undefined);
  
      if (!socketUrl) {
        console.error("❌ No se encontró la variable VITE_MICROSERVICE_CHAT_NOTIFICATION_SOCKET_URL");
        return;
      }
  
      console.log("🔌 Conectando al socket:", socketUrl);
  
      const newSocket = io(socketUrl, {
        withCredentials: true,
        transports: ["websocket", "polling"], // usa solo websocket para evitar polling
        reconnectionAttempts: 5,   // intenta reconectar hasta 5 veces
        reconnectionDelay: 1000,   // espera 1s entre intentos
      });
  
      // Eventos de conexión
      newSocket.on("connect", () => {
        console.log("✅ Conectado al servidor socket:", newSocket.id);
      });
  
      newSocket.on("disconnect", (reason) => {
        console.warn("⚠️ Desconectado del servidor socket:", reason);
      });
  
      newSocket.on("connect_error", (err) => {
        console.log(err)
        console.error("🚨 Error de conexión con socket:", err.message);
      });
  
      newSocket.on("error", (err) => {
        console.error("🚨 Error general del socket:", err);
      });
  
      // Guarda la instancia
      setSocket(newSocket);
  
      // Limpieza al desmontar
      return () => {
        console.log("🧹 Cerrando conexión de socket...");
        newSocket.disconnect();
        setSocket(null);
      };
    }, []);
  
    return (
      <SocketContext.Provider value={{ socket }}>
        {children}
      </SocketContext.Provider>
    );
  };

// Custom hook to get Socket.io instance
export const useSocket = () => {
    const context = useContext(SocketContext);
    if (!context) {
        throw new Error("useSocket must be used within a SocketProvider");
    }
    return context.socket;
}