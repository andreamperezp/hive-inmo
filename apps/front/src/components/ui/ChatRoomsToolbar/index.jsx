import "./ChatRoomsToolbar.scss";

/**
 * Buscador y filtro rápido (Todos / No leídos) para la lista de conversaciones.
 */
const ChatRoomsToolbar = ({ query, onQueryChange, onlyUnread, onOnlyUnreadChange }) => (
  <div className="chat-rooms-toolbar">
    <label className="chat-rooms-search">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
        <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        placeholder="Buscar conversación"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        aria-label="Buscar conversación"
      />
    </label>
    <div className="chat-rooms-chips" role="group" aria-label="Filtrar conversaciones">
      <button
        type="button"
        className={`chat-rooms-chip ${!onlyUnread ? "is-active" : ""}`}
        onClick={() => onOnlyUnreadChange(false)}
      >
        Todos
      </button>
      <button
        type="button"
        className={`chat-rooms-chip ${onlyUnread ? "is-active" : ""}`}
        onClick={() => onOnlyUnreadChange(true)}
      >
        No leídos
      </button>
    </div>
  </div>
);

export default ChatRoomsToolbar;
