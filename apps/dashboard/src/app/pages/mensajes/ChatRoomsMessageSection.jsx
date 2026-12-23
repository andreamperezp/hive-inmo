"use client";

import { useState, useRef, useEffect } from "react";
import { useSearchParams, useLocation } from "react-router-dom";

import AvatarChat from "@/components/ui/AvatarChat";
import MessageChatBubble from "@/components/ui/MessageChatBubble";
import FileIcons from "@/components/ui/FileIcons";
import { PageSkeleton } from "@/components/ui";
import { getBase64 } from "@/utils";
import getFileUrlInfo from "@/utils/getFileUrlInfo";
import formatCustomDate from "@/utils/formatCustomDate";
import fileWeightFormat from "@/utils/fileWeightFormat";

import MessageIcon from "@/assets/message-icon.svg?react";
import AttachFileIcon from "@/assets/attach-file-icon.svg?react";
import CrossIcon from "@/assets/close-chat-icon.svg?react";
import FileDownloadIcon from "@/assets/file_download.svg?react";
import ChatBackIcon from "@/assets/chat-back-icon.svg?react";
import FileChatIcon from "@/assets/file-chat-icon.svg?react";

import { useAuth } from "@/contexts/AuthContext";
import {
  getChatRooms,
  getChatFiles,
  getChatMessages,
  sendMessage,
  updateMessageStatus,
  getChatRoomById,
  getLatestChatMessageSent,
} from "@/services/chat";
import { useSocket } from "@/contexts/SocketContext";
import useSocketRoom from "@/hooks/useSocketRoom";
import { useToast } from "@/contexts/ToastContext";
import { getAppUrl } from "@/utils/appUrl";

const ChatRoomsMessageSection = () => {
  const { user } = useAuth();
  const socket = useSocket();
  const { showError } = useToast();
  const [searchParams] = useSearchParams();

  const [onlineUsersId, setOnlineUsersId] = useState([]);

  const [checkTheLatestChatMessageSent, setCheckTheLatestChatMessageSent] =
    useState(false);
  const [chatIdToSelect, setChatIdToSelect] = useState();

  const [wasFirstLoading, setWasFirstLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [allChatRooms, setAllChatRooms] = useState([]);
  const [chatRooms, setChatRooms] = useState([]);
  const [chatTotalRooms, setChatTotalRooms] = useState(0);
  const [roleGroupsOption, setRoleGroupsOption] = useState("consultoria");
  const [currentPageRooms, setCurrentPageRooms] = useState(1);
  const pageSizeRooms = 15;
  const roomListRef = useRef();
  const isLoadingMoreRoomsRef = useRef(false);

  const [chatSelected, setChatSelected] = useState(null);

  const [chatFiles, setChatFiles] = useState([]);
  const [totalChatFiles, setTotalChatFiles] = useState(0);
  const [currentPageFiles, setCurrentPageFiles] = useState(1);
  const pageSizeFiles = 10;
  const filesListRef = useRef();

  const [chatMessages, setChatMessages] = useState([]);
  const [chatTotalMessages, setChatTotalMessages] = useState(0);
  const [currentPageMessages, setCurrentPageMessages] = useState(1);
  const pageSizeMessages = 15;
  const [totalUnreadMessages, setTotalUnreadMessages] = useState(0);
  const [messageToReplySelected, setMessageToReplySelected] = useState(null);

  const messageBubbleRef = useRef();
  const messageBubbleBottomRef = useRef(null);
  const lastMessageIdRef = useRef(null);
  const chatStateRef = useRef({ messages: [], total: 0 });
  const prevMsgBuubleScrollHeightRef = useRef(0);
  const isLoadingMoreMessagesRef = useRef(false);
  const hasHandledQueryRef = useRef(false);

  const [messageInput, setMessageInput] = useState("");
  const [isTextareaOnFocus, setIsTextareaOnFocus] = useState(false);
  const fileInputRef = useRef(null);
  const messageTextareaRef = useRef(null);
  const [file, setFile] = useState(null);

  const [isSubmittingMessage, setIsSubmittingMessage] = useState(false);

  const [openChatFiles, setOpenChatFiles] = useState(false);

  const [searchingForUser, setSearchingForUser] = useState(false);

  const searchUserInAllGroups = async (userId) => {
    if (searchingForUser) return;

    setSearchingForUser(true);

    // Search in all chat rooms
    try {
      const res = await getChatRooms(1, pageSizeRooms, user.id);
      const { rows } = res;

      const targetChat = rows.find((chat) => chat.withUser.id === userId);
      if (targetChat) {
        setChatSelected(targetChat);
        setSearchingForUser(false);
        return;
      }
    } catch (error) {
      console.error(`Error searching user in all groups:`, error);
    }

    setSearchingForUser(false);
  };

  const getRooms = async () => {
    try {
      // Get all chat rooms without role filter
      const res = await getChatRooms(currentPageRooms, pageSizeRooms, user.id);

      const { rows, count, totalUnreadMessages } = res;

      // Update all chat rooms (unfiltered)
      setAllChatRooms((prev) => {
        if (currentPageRooms === 1) {
          return rows;
        } else {
          // Merge and deduplicate by id
          const merged = [...prev, ...rows];
          const unique = Array.from(
            new Map(merged.map((room) => [room.id, room])).values()
          );
          return unique;
        }
      });

      setChatTotalRooms(count || 0);
      if (typeof totalUnreadMessages === "number") {
        setTotalUnreadMessages(totalUnreadMessages);
      }

      if (chatIdToSelect) {
        const chat = rows.find((chat) => chat.id === chatIdToSelect);
        if (chat) {
          setChatSelected(chat);
          setChatIdToSelect(null);
        }
      }

      // Reset loading flag after rooms are loaded
      isLoadingMoreRoomsRef.current = false;

      if (!wasFirstLoading) {
        setWasFirstLoading(true);
      }
      setIsInitialLoading(false);
    } catch (error) {
      console.error(error);
      setIsInitialLoading(false);
    }
  };

  const getLatestChat = async () => {
    try {
      const res = await getLatestChatMessageSent(user.id);
      const { chatId } = res;

      setChatIdToSelect(chatId);

      // No need to check chat since we show all chats

      if (!checkTheLatestChatMessageSent) {
        setCheckTheLatestChatMessageSent(true);
      }
      setIsInitialLoading(false);
    } catch (error) {
      console.error(error);
      setIsInitialLoading(false);
    }
  };

  // Obtener los chat rooms del usuario
  useEffect(() => {
    if (user) {
      const userIdParam = searchParams.get("userId");

      if (checkTheLatestChatMessageSent || userIdParam) {
        getRooms();
      } else {
        getLatestChat();
      }
    }
  }, [user, currentPageRooms, checkTheLatestChatMessageSent]);

  // Abrir chat automáticamente si hay userId en query params
  const { pathname } = useLocation();
  useEffect(() => {
    const userId = searchParams.get("userId");

    if (!userId) return;
    if (hasHandledQueryRef.current) return;
    if (chatSelected || searchingForUser || !wasFirstLoading) return;

    // Evitar re-ejecuciones y limpiar la URL sin navegar/refrescar
    hasHandledQueryRef.current = true;
    if (typeof window !== "undefined") {
      try {
        window.history.replaceState(window.history.state, "", pathname);
      } catch {
        // intentionally ignored: replaceState may fail on some browsers/environments
        void 0;
      }
    }

    // Primero buscar en la lista actual
    const targetChat = chatRooms.find((chat) => chat.withUser.id === userId);

    if (targetChat) {
      setChatSelected(targetChat);
    } else {
      // Si no se encuentra, buscar en todos los grupos de roles
      searchUserInAllGroups(userId);
    }
  }, [
    chatRooms,
    searchParams,
    chatSelected,
    searchingForUser,
    wasFirstLoading,
    pathname,
  ]);

  const resetChatRoomsPagination = () => {
    if (currentPageRooms === 1) {
      getRooms();
    } else {
      setCurrentPageRooms(1);
    }
  };

  // Show all chat rooms without filtering
  useEffect(() => {
    setChatRooms(allChatRooms);
  }, [allChatRooms]);

  // Scroll infinity del paginado de los chat rooms
  useEffect(() => {
    const container = roomListRef.current;
    if (!container) return;

    let timeoutId = null;

    const handleScroll = () => {
      if (isLoadingMoreRoomsRef.current) return;

      // Clear previous timeout
      if (timeoutId) {
        clearTimeout(timeoutId);
      }

      // Debounce scroll events for better mobile performance
      timeoutId = setTimeout(() => {
        const { scrollTop, clientHeight, scrollHeight } = container;
        const threshold = 100; // Threshold for triggering load
        const isNearBottom =
          scrollTop + clientHeight >= scrollHeight - threshold;

        if (isNearBottom && allChatRooms.length < chatTotalRooms) {
          isLoadingMoreRoomsRef.current = true;
          setCurrentPageRooms((prev) => prev + 1);
        }
      }, 100); // 100ms debounce
    };

    // Use passive listener for better mobile performance
    container.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      container.removeEventListener("scroll", handleScroll);
    };
  }, [allChatRooms?.length, chatTotalRooms]);

  // Socket para obtener los usuarios conectados y actualizar en tiempo real el orden de los chat rooms
  useEffect(() => {
    if (!socket || !user) return;

    socket.emit("getOnlineUsers");

    const handleUserOnlineStatus = ({ userId, isOnline }) => {
      setOnlineUsersId((prev) =>
        isOnline
          ? [...new Set([...prev, userId])]
          : prev.filter((id) => id !== userId)
      );
    };

    const handleOnlineUsersList = (users) => {
      setOnlineUsersId(users);
    };

    const handleUpdateRooms = async ({ roomId }) => {
      if (!roomId) return;

      try {
        const res = await getChatRoomById(roomId, user.id);

        if (!res.chat) return;

        // Update all chat rooms (unfiltered)
        setAllChatRooms((prev) => {
          const filtered = prev.filter((room) => room.id !== res.chat.id);
          return [res.chat, ...filtered];
        });

        if (typeof res.totalUnreadMessages === "number") {
          setTotalUnreadMessages(res.totalUnreadMessages);
        }
      } catch {
        resetChatRoomsPagination();
      }
    };

    socket.on("userOnlineStatus", handleUserOnlineStatus);
    socket.on("onlineUsersList", handleOnlineUsersList);
    socket.on("updateUserRooms", handleUpdateRooms);

    return () => {
      socket.off("userOnlineStatus", handleUserOnlineStatus);
      socket.off("onlineUsersList", handleOnlineUsersList);
      socket.off("updateUserRooms", handleUpdateRooms);
    };
  }, [socket, user, currentPageRooms]);

  const handleChangeRoleGroupOption = (role) => {
    setRoleGroupsOption(role);
  };

  const handleSelectChat = (chat) => {
    setChatSelected(chat);

    setAllChatRooms((prev) =>
      prev.map((room) =>
        room.id === chat.id ? { ...room, unreadMessages: 0 } : room
      )
    );

    setTotalUnreadMessages((prev) => Math.max(0, prev - chat.unreadMessages));
  };

  useSocketRoom(
    socket,
    "joinChat",
    chatSelected ? chatSelected.id : null,
    "leaveChat"
  );

  const getFiles = async () => {
    try {
      const res = await getChatFiles(
        currentPageFiles,
        pageSizeFiles,
        chatSelected.id
      );

      const { count, rows } = res;

      setChatFiles(rows);
      setTotalChatFiles(count);
    } catch (error) {
      console.error(error);
    }
  };

  const resetChatFilesPagination = () => {
    if (currentPageFiles === 1) {
      getFiles();
    } else {
      setCurrentPageFiles(1);
    }
  };

  // Scroll infinity del paginado del historial de archivos del chat selecionado
  useEffect(() => {
    const container = filesListRef.current;
    if (!container) return;

    const handleScroll = () => {
      const { scrollTop, clientHeight, scrollHeight } = container;

      if (
        scrollTop + clientHeight >= scrollHeight - 100 &&
        chatFiles.length < totalChatFiles
      ) {
        setCurrentPageFiles((prev) => prev + 1);
      }
    };

    container.addEventListener("scroll", handleScroll);
    return () => container.removeEventListener("scroll", handleScroll);
  }, [chatSelected, currentPageFiles, totalChatFiles]);

  const getMessages = async () => {
    try {
      const res = await getChatMessages(
        currentPageMessages,
        pageSizeMessages,
        chatSelected.id
      );

      const { count, rows } = res;

      setChatMessages((prev) => {
        let updatedMessages;

        if (currentPageMessages === 1) {
          updatedMessages = rows;
        } else {
          const allMessages = [...rows, ...prev];
          const uniqueMessages = Array.from(
            new Map(allMessages.map((msg) => [msg.id, msg])).values()
          );
          updatedMessages = uniqueMessages;
        }

        return updatedMessages;
      });

      setChatTotalMessages(count);

      const filterNotMinesAndRead = rows.filter(
        (msg) => msg.author_id !== user.id && !msg.is_read
      );
      if (filterNotMinesAndRead.length > 0) {
        await updateMessageStatus(
          chatSelected.id,
          filterNotMinesAndRead[0].author_id
        );
      }
    } catch (error) {
      console.error(error);
    }
  };

  const resetChatMessagesPagination = () => {
    if (currentPageMessages === 1) {
      getMessages();
    } else {
      setCurrentPageMessages(1);
    }
  };

  // Actualizar los mensajes y el count de mensajes para el páginado con socket
  useEffect(() => {
    chatStateRef.current = { messages: chatMessages, total: chatTotalMessages };
  }, [chatMessages, chatTotalMessages]);

  const messageScrollPagination = () => {
    const { messages, total } = chatStateRef.current;

    if (messages.length < total) {
      setCurrentPageMessages((prev) => prev + 1);
    }
  };

  const handleMessagesScroll = () => {
    const container = messageBubbleRef.current;
    if (!container) return;

    if (container.scrollTop === 0 && !isLoadingMoreMessagesRef.current) {
      prevMsgBuubleScrollHeightRef.current = container.scrollHeight;
      isLoadingMoreMessagesRef.current = true;
      messageScrollPagination();
    }
  };

  // Resetar los chatFiles, el chatMessage y el scroll del container de los mensajes al abrir un nuevo chat
  // Paginado de los mensajes
  useEffect(() => {
    if (chatSelected) {
      resetChatFilesPagination();
      resetChatMessagesPagination();
      setMessageInput("");
      setFile(null);
      setMessageToReplySelected(null);
    }

    const containerMsg = messageBubbleRef.current;
    if (!containerMsg) return;

    containerMsg.addEventListener("scroll", handleMessagesScroll);
    return () =>
      containerMsg.removeEventListener("scroll", handleMessagesScroll);
  }, [chatSelected]);

  // Obtener mensajes antiguos
  useEffect(() => {
    if (chatSelected) {
      getMessages();
    }
  }, [currentPageMessages]);

  // Se usa cuando se abra un chat nuevo
  useEffect(() => {
    const containerMsg = messageBubbleRef.current;
    if (!containerMsg) return;

    if (chatMessages.length > 0 && currentPageMessages === 1) {
      containerMsg.scrollTop = containerMsg.scrollHeight;
    }
  }, [chatMessages, currentPageMessages]);

  // Restaura el scroll despues del paginado de los mensajes
  useEffect(() => {
    const containerMsg = messageBubbleRef.current;
    if (!containerMsg) return;

    if (isLoadingMoreMessagesRef.current) {
      const newScrollHeight = containerMsg.scrollHeight;
      containerMsg.scrollTop =
        newScrollHeight - prevMsgBuubleScrollHeightRef.current;
      isLoadingMoreMessagesRef.current = false;
    }
  }, [chatMessages]);

  // Si el ultimo mensaje enviado es del usuario que lo envio, a este se lo scrolea para abajo
  useEffect(() => {
    if (!chatSelected) return;
    if (chatMessages.length === 0) return;

    const lastMsg = chatMessages[chatMessages.length - 1];

    if (lastMessageIdRef.current === lastMsg.id) return;
    lastMessageIdRef.current = lastMsg.id;

    const containerMsg = messageBubbleRef.current;
    if (!containerMsg) return;

    const nearBottom =
      containerMsg.scrollHeight -
        containerMsg.scrollTop -
        containerMsg.clientHeight <
      100;

    if (lastMsg.author_id === user.id || nearBottom) {
      messageBubbleBottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages, chatSelected, currentPageMessages]);

  // Socket al estar en un chat para recibir los mensajes y actualizar los estados de los mensajes en tiempo real
  useEffect(() => {
    if (!socket || !chatSelected) return;

    const handleLiveMessage = async (data) => {
      setChatMessages((prev) => [...prev, data]);

      // Update chat rooms list when new message arrives
      if (data.chat_id) {
        try {
          const res = await getChatRoomById(data.chat_id, user.id);

          if (!res.chat) return;

          // Update all chat rooms (unfiltered)
          setAllChatRooms((prev) => {
            const filtered = prev.filter((room) => room.id !== res.chat.id);
            return [res.chat, ...filtered];
          });

          if (typeof res.totalUnreadMessages === "number") {
            setTotalUnreadMessages(res.totalUnreadMessages);
          }
        } catch (error) {
          console.error("Error updating chat rooms:", error);
        }
      }

      if (data.author_id !== user.id) {
        await updateMessageStatus(chatSelected.id, data.author_id);

        socket.emit("messagesRead", {
          chat_id: chatSelected.id,
          author_id: data.author_id,
        });
      }

      if (data.file) {
        setChatFiles((prev) => [data.file, ...prev]);
      }
    };

    const handleMessagesRead = (data) => {
      if (data.chat_id === chatSelected.id) {
        setChatMessages((prevMessages) =>
          prevMessages.map((msg) => {
            if (msg.author_id === data.author_id) {
              return { ...msg, is_read: true };
            }
            return msg;
          })
        );
      }
    };

    socket.on("messageLive", handleLiveMessage);
    socket.on("messagesRead", handleMessagesRead);

    return () => {
      socket.off("messageLive", handleLiveMessage);
      socket.off("messagesRead", handleMessagesRead);
    };
  }, [socket, chatSelected]);

  const handleOpenFileSelector = () => {
    fileInputRef.current.click();
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];

    if (file) {
      const mb = 10;
      const maxSize = mb * 1024 * 1024;

      if (file.size > maxSize) {
        showError(`El archivo no puede superar los ${mb} MB`);
        fileInputRef.current.value = "";
        return;
      }

      setFile(file);
    }
  };

  const handleRemoveFileAttached = () => {
    setFile(null);
    fileInputRef.current.value = "";
  };

  // Normaliza contenido HTML pegado desde editores (ej: inicia con <p><strong>)
  const normalizeHtmlPreview = (raw) => {
    const isString = typeof raw === "string";
    const normalized = isString ? raw.replace(/^\uFEFF/, "").trimStart() : "";
    if (isString && /^<p>\s*<strong>/i.test(normalized)) {
      return normalized
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    }
    return raw;
  };

  const onSubmitSendMessage = async (e) => {
    e.preventDefault();
    setIsSubmittingMessage(true);

    const formData = new FormData(e.currentTarget);
    formData.append("chatId", chatSelected.id);
    formData.append("userId", user.id);
    formData.append("otherUserId", chatSelected.withUser.id);

    if (file) {
      const fileBase64Format = await getBase64(file);
      const fileName = file.name.split(".")[0];
      const sizeInMb = (file.size / (1024 * 1024)).toFixed(2);

      formData.append("file", fileBase64Format);
      formData.append("fileName", fileName);
      formData.append("weightMb", sizeInMb);
    }

    if (messageToReplySelected) {
      formData.append("replyMsgId", messageToReplySelected.id);
    }

    const formValues = Object.fromEntries(formData);

    try {
      await sendMessage(formValues);

      setMessageToReplySelected(null);
      setMessageInput("");
      setFile(null);
      e.target.reset();
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmittingMessage(false);
    }
  };

  // Auto-resize textarea whenever content changes programmatically
  useEffect(() => {
    const el = messageTextareaRef.current;
    if (!el) return;

    // Check if on mobile
    const isMobile = window.innerWidth <= 1367;
    if (isMobile) return;

    const MAX = 152;
    // Only reset to auto if we're below max, otherwise keep fixed to avoid layout jumps
    if (el.scrollHeight <= MAX) {
      el.style.height = "auto";
      const next = Math.min(MAX, Math.max(50, el.scrollHeight));
      el.style.height = next + "px";
    } else {
      el.style.height = MAX + "px";
    }
    el.style.overflowY = el.scrollHeight > MAX ? "auto" : "hidden";
    // Prevent scroll chaining when capped
    if (el.scrollHeight > MAX) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messageInput]);

  // Show skeleton while initial loading
  if (isInitialLoading) {
    return <PageSkeleton variant="messages" />;
  }

  return (
    <section className="hive-chat-rooms-messages-section">
      <div className="hive-chat-title-header">
        <h1>mensajes</h1>
        {totalUnreadMessages > 0 && (
          <div className="hive-chat-title-unread-messages">
            {totalUnreadMessages}
          </div>
        )}
      </div>

      <div className="hive-chat-rooms-messages-files-holder">
        {/* CHAT ROOMS */}
        <article className="hive-chat-rooms">
          <div className="role-groups-tab-buttons">
            <button
              type="button"
              className={`role-group-tab-button ${
                roleGroupsOption === "consultoria" ? "role-group-active" : ""
              }`}
              onClick={() => handleChangeRoleGroupOption("consultoria")}
            >
              Consultoría
            </button>
            {/* <hr className="tab-buttons-vertical-divider" />
            <button
              type="button"
              className={`role-group-tab-button ${
                roleGroupsOption === "anuncios" ? "role-group-active" : ""
              }`}
              onClick={() => handleChangeRoleGroupOption("anuncios")}
            >
              Soporte
            </button> */}
          </div>

          <div ref={roomListRef} className="hive-chat-rooms-list">
            {chatRooms?.map((chat) => {
              return (
                <button
                  type="button"
                  key={chat.id}
                  className={`chat-room-button ${
                    chatSelected?.id === chat.id ? "chat-room-open" : ""
                  }`}
                  onClick={() => handleSelectChat(chat)}
                >
                  <div className="room-avatar-username">
                    <AvatarChat
                      imgUrl={chat.withUser?.avatarUrl}
                      isConnected={
                        onlineUsersId.includes(chat.withUser.id) ?? false
                      }
                    />
                    <div className="username-last-message">
                      <h4>{chat.withUser.name}</h4>
                      {(() => {
                        const raw = chat.messages[0]?.message;
                        const isString = typeof raw === "string";
                        const normalized = isString
                          ? raw.replace(/^\uFEFF/, "").trimStart()
                          : "";
                        if (isString && /^<p>\s*<strong>/i.test(normalized)) {
                          const plain = normalized
                            .replace(/<[^>]*>/g, " ") // remove all HTML tags
                            .replace(/&nbsp;/g, " ") // decode common nbsp
                            .replace(/\s+/g, " ") // collapse whitespace
                            .trim();
                          return <p>{plain}</p>;
                        }
                        return (
                          <p>
                            {isString && raw !== ""
                              ? raw
                              : chat.messages[0]?.file
                              ? "Archivo"
                              : null}
                          </p>
                        );
                      })()}{" "}
                    </div>
                  </div>
                  <div className="room-last-time-unread-message">
                    <p>
                      {chat.messages?.length > 0
                        ? formatCustomDate(chat.messages[0]?.created_at)
                        : null}
                    </p>
                    {chat.unreadMessages > 0 && (
                      <span className="room-total-unread-message">
                        {chat.unreadMessages}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </article>

        {/* MESSAGES BUBBLE */}
        <article
          className={`hive-chat-room-messages ${
            chatSelected ? "show-chat" : ""
          }`}
        >
          {chatSelected ? (
            <>
              <div className="room-messages-bubble">
                <div className="messages-bubble-header">
                  <div className="bubble-header-user">
                    <button
                      type="button"
                      className="header-back-chat-btn"
                      onClick={() => setChatSelected(null)}
                    >
                      <ChatBackIcon />
                    </button>
                    <a
                      href={`${getAppUrl()}/perfil/${
                        chatSelected.withUser?.id
                      }`}
                      className="header-user-profile"
                    >
                      <AvatarChat
                        imgUrl={chatSelected.withUser?.avatarUrl}
                        isConnected={
                          onlineUsersId.includes(
                            chatSelected?.withUser?.id || 1
                          ) ?? false
                        }
                      />
                      <h3>{chatSelected.withUser.name}</h3>
                    </a>
                  </div>

                  <button
                    type="button"
                    className="header-file-chat-btn"
                    onClick={() => setOpenChatFiles(true)}
                  >
                    <FileChatIcon />
                  </button>
                </div>

                <div ref={messageBubbleRef} className="messages-bubble-body">
                  {chatMessages?.map((msg) => {
                    const replyMessageRaw = msg.replyTo?.message;
                    const replyMessage =
                      typeof replyMessageRaw === "string" &&
                      replyMessageRaw !== ""
                        ? normalizeHtmlPreview(replyMessageRaw)
                        : getFileUrlInfo(msg.replyTo?.file?.url).fullFileName;

                    return (
                      <MessageChatBubble
                        key={msg.id}
                        message={msg?.message}
                        isMine={user?.id === msg.author_id}
                        isRead={msg.is_read}
                        replyMsg={replyMessage}
                        fileUrl={msg.file?.url}
                        fileWeight={msg.file?.weight_mb}
                        sentAt={msg.created_at}
                        onClickReplyBtn={() => setMessageToReplySelected(msg)}
                      />
                    );
                  })}
                  <div ref={messageBubbleBottomRef} />
                </div>
              </div>

              <form
                className="room-message-send-form"
                onSubmit={onSubmitSendMessage}
                method="post"
                autoComplete="off"
              >
                {file && (
                  <article className="file-attached-to-upload">
                    <p>{file.name}</p>
                    <button
                      type="button"
                      className="file-attached-remove-btn"
                      onClick={handleRemoveFileAttached}
                    >
                      <CrossIcon />
                    </button>
                  </article>
                )}

                {messageToReplySelected && (
                  <article className="message-to-reply">
                    <p>
                      {typeof messageToReplySelected.message === "string" &&
                      messageToReplySelected.message !== ""
                        ? normalizeHtmlPreview(messageToReplySelected.message)
                        : getFileUrlInfo(messageToReplySelected.file.url)
                            .fullFileName}
                    </p>
                    <button
                      type="button"
                      className="message-reply-remove-btn"
                      onClick={() => setMessageToReplySelected(null)}
                    >
                      <CrossIcon />
                    </button>
                  </article>
                )}

                <div className="message-send-input-submit">
                  <div
                    className={`input-attach-file ${
                      isTextareaOnFocus ? "input-focus" : ""
                    }`}
                  >
                    <textarea
                      ref={messageTextareaRef}
                      name="message"
                      id="message"
                      placeholder="Escribí algo aquí..."
                      required={!file}
                      onKeyDown={(e) => {
                        if (
                          e.key === "Enter" &&
                          !e.shiftKey &&
                          !isSubmittingMessage
                        ) {
                          e.preventDefault();
                          const form = e.currentTarget.closest(
                            ".room-message-send-form"
                          );
                          if (form && e.target.value.trim() !== "") {
                            form.dispatchEvent(
                              new Event("submit", {
                                cancelable: true,
                                bubbles: true,
                              })
                            );
                          }
                        }
                      }}
                      onFocus={() => setIsTextareaOnFocus(true)}
                      onBlur={() => setIsTextareaOnFocus(false)}
                      value={messageInput}
                      onInput={(e) => {
                        const el = e.currentTarget;

                        // Check if on mobile
                        const isMobile = window.innerWidth <= 1367;
                        if (isMobile) return;

                        const MAX = 152;
                        // Only reset to auto while below max height; keep fixed at MAX to avoid jump-to-top
                        if (el.scrollHeight <= MAX) {
                          el.style.height = "auto";
                          const next = Math.min(
                            MAX,
                            Math.max(50, el.scrollHeight)
                          );
                          el.style.height = next + "px";
                        } else {
                          el.style.height = MAX + "px";
                        }
                        el.style.overflowY =
                          el.scrollHeight > MAX ? "auto" : "hidden";
                        if (el.scrollHeight > MAX) {
                          el.scrollTop = el.scrollHeight;
                        }
                      }}
                      onChange={(e) => setMessageInput(e.target.value)}
                    ></textarea>
                    <input
                      type="file"
                      ref={fileInputRef}
                      style={{ display: "none" }}
                      onChange={handleFileChange}
                      accept="
                                                .doc,.docx,.odt,
                                                .xls,.xlsx,.csv,.ods,
                                                .pdf,
                                                .png,.jpg,.jpeg,.gif
                                            "
                    />

                    <button
                      type="button"
                      className="attach-file-btn"
                      onClick={handleOpenFileSelector}
                      disabled={file}
                    >
                      <AttachFileIcon />
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="message-send-input-submit-btn"
                    disabled={
                      isSubmittingMessage ||
                      (messageInput.trim() === "" && !file)
                    }
                  >
                    {(messageInput.trim() !== "" || file) && (
                      <>
                        <div className="loader"></div>
                        <span>Enviar</span>
                      </>
                    )}
                    {messageInput.trim() === "" && !file && "Enviar"}
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="no-chat-room-selected">
              <MessageIcon />
              <h2>Chat no seleccionado</h2>
            </div>
          )}
        </article>

        {/* CHAT FILES */}
        {chatSelected && (
          <article
            className={`hive-chat-room-files ${
              openChatFiles ? "show-chat-files" : ""
            }`}
          >
            <div className="chat-files-header">
              <button
                type="button"
                className="header-back-files-btn"
                onClick={() => setOpenChatFiles(false)}
              >
                <ChatBackIcon />
              </button>
              <h2>Historial de archivos</h2>
            </div>

            <div ref={filesListRef} className="chat-files-list">
              {chatFiles?.map((file) => {
                const fileUrlInfo = getFileUrlInfo(file.url);

                return (
                  <a
                    href={file.url}
                    key={file.id}
                    className="chat-file"
                    title={fileUrlInfo.name}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <div className="file-info">
                      <FileIcons fileExtension={fileUrlInfo.extension} />
                      <div className="file-name-weight">
                        <p>{fileUrlInfo.name}</p>
                        <h6>{fileWeightFormat(file.weight_mb)}</h6>
                      </div>
                    </div>
                    <FileDownloadIcon />
                  </a>
                );
              })}
            </div>
          </article>
        )}
      </div>
    </section>
  );
};

export default ChatRoomsMessageSection;
