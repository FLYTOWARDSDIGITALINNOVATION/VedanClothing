import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaCheckCircle, FaExclamationCircle, FaHeart, FaShoppingCart, FaTimes } from "react-icons/fa";
import API_BASE_URL from "../api";
import "./ToastContext.css";

const ToastContext = createContext({
  showToast: () => {},
});

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const navigate = useNavigate();
  const timersRef = useRef(new Map());

  const dismissToast = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback(
    ({
      type = "cart",
      title,
      message,
      image,
      actionLabel,
      actionPath,
      duration = 3000,
    }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      setToasts((prev) => [
        ...prev.slice(-2),
        { id, type, title, message, image, actionLabel, actionPath },
      ]);

      const timer = setTimeout(() => {
        dismissToast(id);
      }, duration);
      timersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  const renderIcon = (type) => {
    if (type === "wishlist") return <FaHeart />;
    if (type === "error") return <FaExclamationCircle />;
    if (type === "info") return <FaHeart />;
    return <FaShoppingCart />;
  };

  const resolveImage = (image) => {
    if (!image) return "";
    return image.startsWith("/") ? `${API_BASE_URL}${image}` : image;
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="true">
        {toasts.map((toast) => {
          const thumbSrc = resolveImage(toast.image);
          return (
            <div key={toast.id} className={`toast-popup toast-${toast.type}`} role="status">
              <div className="toast-icon-badge">
                {toast.type === "cart" ? <FaCheckCircle className="toast-badge-sub" /> : null}
                {renderIcon(toast.type)}
              </div>

              {thumbSrc && (
                <img src={thumbSrc} alt={toast.message || toast.title} className="toast-thumb" />
              )}

              <div className="toast-body">
                <p className="toast-title">{toast.title}</p>
                {toast.message && <p className="toast-message">{toast.message}</p>}
                {toast.actionLabel && toast.actionPath && (
                  <button
                    type="button"
                    className="toast-action-btn"
                    onClick={() => {
                      dismissToast(toast.id);
                      navigate(toast.actionPath);
                    }}
                  >
                    {toast.actionLabel}
                  </button>
                )}
              </div>

              <button
                type="button"
                className="toast-close-btn"
                aria-label="Close notification"
                onClick={() => dismissToast(toast.id)}
              >
                <FaTimes />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
