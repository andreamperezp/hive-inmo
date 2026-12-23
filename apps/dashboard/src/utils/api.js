import axios from "axios";
import { API_URL } from "@/utils/apiUrl";

// Base configuration for Vite (client-only)
const baseConfig = {
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
};

export const api = axios.create(baseConfig);

// Public endpoints that do not require Authorization header
const PUBLIC_ENDPOINTS = [
  "/auth/login" 
];

api.interceptors.request.use(
  (config) => {
    try {
      const isPublic = PUBLIC_ENDPOINTS.some((endpoint) =>
        (config.url || "").includes(endpoint)
      );
      if (isPublic) return config;

      // Only in browser; read token from cookie if present
      if (typeof window !== "undefined") {
        const token = document.cookie
          .split("; ")
          .find((row) => row.startsWith("accessToken="))
          ?.split("=")[1];
        if (token) {
          config.headers = config.headers || {};
          config.headers.Authorization = `Bearer ${token}`;
        }
      }
    } catch {
      // noop: proceed without token
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401 && typeof window !== "undefined") {
      // Redirect to login on unauthorized
      window.location.href = "/";
    }
    return Promise.reject(error);
  }
);

export default api;


