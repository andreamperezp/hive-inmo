"use client"
import { createContext, useContext, useState } from "react";
import Toast from "../components/ui/Toast/Toast";

const ToastContext = createContext();

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
};

export const ToastProvider = ({ children }) => {
  const [toast, setToast] = useState({
    show: false,
    status: 200,
    textSuccess: "",
    textError: "",
    duration: 3000,
    linkToPost: null,
    linkLabel: "Ver publicación compartida",
    onRetry: null,
  });

  const showToast = (status, textSuccess, textError, duration = 3000, linkToPost = null, linkLabel = "Ver publicación compartida", onRetry = null) => {
    setToast({
      onRetry,
      show: true,
      status,
      textSuccess,
      textError,
      duration,
      linkToPost,
      linkLabel,
    });
  };

  const hideToast = () => {
    setToast(prev => ({ ...prev, show: false }));
  };

  const showSuccess = (message, duration = 3000, linkToPost = null, linkLabel = "Ver publicación compartida") => {
    showToast(200, message, "", duration, linkToPost, linkLabel);
  };

  /**
   * Muestra un error. Si se pasa onRetry, el aviso suma el botón "Reintentar"
   * y se queda más tiempo en pantalla para que se pueda tocar.
   * Uso: showError("No se pudo enviar.", 3000, () => enviar())
   */
  const showError = (message, duration = 3000, onRetry = null) => {
    showToast(404, "", message, onRetry ? Math.max(duration, 7000) : duration, null, undefined, onRetry);
  };

  return (
    <ToastContext.Provider value={{ showToast, showSuccess, showError, hideToast }}>
      {children}
      <Toast
        showToast={toast.show}
        setShowToast={hideToast}
        status={toast.status}
        textSuccess={toast.textSuccess}
        textError={toast.textError}
        duration={toast.duration}
        linkToPost={toast.linkToPost}
        linkLabel={toast.linkLabel}
        onRetry={toast.onRetry}
      />
    </ToastContext.Provider>
  );
};
