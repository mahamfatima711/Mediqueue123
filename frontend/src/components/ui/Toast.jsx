import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { CheckCircle2, AlertTriangle, Info } from "lucide-react";

const ToastContext = createContext(null);

const icons = { success: CheckCircle2, error: AlertTriangle, info: Info };
const borders = { success: "border-l-green-500", error: "border-l-red-500", info: "border-l-gray-400" };

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const push = useCallback((type, message) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3800);
  }, []);

  const api = useMemo(() => ({
    success: (message) => push("success", message),
    error: (message) => push("error", message),
    info: (message) => push("info", message),
  }), [push]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-80 flex-col gap-2">
        {toasts.map((toast) => {
          const Icon = icons[toast.type] || icons.info;
          return (
            <div key={toast.id} className={`pointer-events-auto flex items-start gap-2 rounded-lg border border-gray-200 border-l-4 bg-white px-4 py-3 text-sm text-gray-700 shadow-raised ${borders[toast.type] || borders.info}`}>
              <Icon size={16} className="mt-0.5 shrink-0 text-gray-500" />
              <span>{toast.message}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
};

export default ToastProvider;
