import { X } from "lucide-react";

export const Modal = ({ open, title, onClose, children, wide = false }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
      <div className={`w-full ${wide ? "max-w-3xl" : "max-w-lg"} rounded-xl border border-gray-200 bg-white shadow-raised`}>
        <header className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h3 className="text-sm font-bold text-gray-900">{title}</h3>
          <button onClick={onClose} className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600">
            <X size={16} />
          </button>
        </header>
        <div className="max-h-[70vh] overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog = ({ open, title = "Please confirm", message, confirmLabel = "Confirm", busy = false, onConfirm, onCancel }) => (
  <Modal open={open} title={title} onClose={onCancel}>
    <p className="text-sm text-gray-600">{message}</p>
    <div className="mt-5 flex justify-end gap-2">
      <button onClick={onCancel} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50">Keep</button>
      <button onClick={onConfirm} disabled={busy}
        className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-60">
        {busy ? "Working…" : confirmLabel}
      </button>
    </div>
  </Modal>
);

export default Modal;
