"use client";

import { useState } from "react";
import Image from "next/image";
import { getInitials } from "@/utils/chatRooms";
import "./AvatarChat.scss";

/**
 * Avatar del chat con indicador de conexión.
 * Sin imagen (o si falla), muestra las iniciales del nombre.
 *
 * @param {string} [imgUrl] - URL de la foto.
 * @param {boolean} [isConnected] - Muestra el punto verde si está en línea.
 * @param {string} [name] - Nombre, para las iniciales.
 * @param {boolean} [highlight] - Fondo ámbar (Soporte).
 */
const AvatarChat = ({ imgUrl = "", isConnected = false, name = "", highlight = false }) => {
    const [failed, setFailed] = useState(false);
    const showImage = imgUrl && !failed;

    return (
        <article className={`avatar-chat ${highlight ? "avatar-chat-highlight" : ""}`}>
            {
                showImage ? (
                    <Image src={imgUrl} alt={name || "Avatar"} className="image-avatar-chat" width={36} height={36} loading="lazy" decoding="async" onError={() => setFailed(true)} />
                ) : (
                    <div className="default-avatar-chat" aria-hidden="true">{getInitials(name)}</div>
                )
            }
            {isConnected && <span className="connection-status-chat status-conected" />}
        </article>
    );
}

export default AvatarChat;
