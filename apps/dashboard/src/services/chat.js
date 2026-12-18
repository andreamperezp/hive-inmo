import axios from "axios";

// Dedicated client for Chat/Notification microservice
const chatApi = axios.create({
  baseURL: import.meta.env.VITE_MICROSERVICE_CHAT_NOTIFICATION_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach static API key if provided
chatApi.interceptors.request.use(
  (config) => {
    const apiKey = import.meta.env.VITE_MICROSERVICE_CHAT_NOTIFICATION_API_KEY;
    if (apiKey) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${apiKey}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

function extractData(response) {
  return response?.data?.data ?? response?.data;
}

function rethrow(error, fallback = "Request failed") {
  const message = error?.response?.data?.message || error?.message || fallback;
  throw new Error(message);
}

// Create a new chat
export async function createChat(user1Id, user2Id, isWithAdmin = false, isAdminConsultant = false) {
  try {
    const res = await chatApi.post("/chat/create", {
      user1: user1Id,
      user2: user2Id,
      isWithAdmin,
      isAdminConsultant,
    });
    return extractData(res);
  } catch (error) {
    rethrow(error, "Unable to create chat");
  }
}

// Get user chat rooms
export async function getChatRooms(page, pageSize, userId, role = "") {
  try {
    const res = await chatApi.get("/chat/get-rooms", {
      params: { page, pageSize, userId, role },
    });
    return extractData(res);
  } catch (error) {
    rethrow(error, "Unable to fetch chat rooms");
  }
}

// Get an user chat room by id
export async function getChatRoomById(chatId, userId) {
  try {
    const res = await chatApi.get("/chat/get-room-by-id", {
      params: { chatId, userId },
    });
    return extractData(res);
  } catch (error) {
    rethrow(error, "Unable to fetch chat room");
  }
}

// Get chat files
export async function getChatFiles(page, pageSize, chatId) {
  try {
    const res = await chatApi.get("/chat/get-files", {
      params: { page, pageSize, chatId },
    });
    return extractData(res);
  } catch (error) {
    rethrow(error, "Unable to fetch chat files");
  }
}

// Get chat messages
export async function getChatMessages(page, pageSize, chatId) {
  try {
    const res = await chatApi.get("/chat/get-messages", {
      params: { page, pageSize, chatId },
    });
    return extractData(res);
  } catch (error) {
    rethrow(error, "Unable to fetch chat messages");
  }
}

// Send a chat message to the server
// data: { chatId, userId, otherUserId, message?, file?, fileName?, weightMb?, replyMsgId? }
export async function sendMessage(data) {
  try {
    const res = await chatApi.post("/chat/send-message", data);
    return extractData(res);
  } catch (error) {
    rethrow(error, "Unable to send message");
  }
}

// Update messages status
export async function updateMessageStatus(chatId, userId) {
  try {
    await chatApi.put("/chat/update-message-status", { chatId, userId });
    return;
  } catch (error) {
    rethrow(error, "Unable to update message status");
  }
}

// Get the latest chat message sent
export async function getLatestChatMessageSent(userId) {
  try {
    const res = await chatApi.get("/chat/get-latest-chat-message-sent", {
      params: { userId },
    });
    return extractData(res);
  } catch (error) {
    rethrow(error, "Unable to get latest message");
  }
}

export default {
  createChat,
  getChatRooms,
  getChatRoomById,
  getChatFiles,
  getChatMessages,
  sendMessage,
  updateMessageStatus,
  getLatestChatMessageSent,
};


