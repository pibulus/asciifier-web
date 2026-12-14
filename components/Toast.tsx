// ===================================================================
// TOAST NOTIFICATION - CRT-Native Top-Layer Status Toasts
// ===================================================================

import { signal, useSignal } from "@preact/signals";
import { useEffect } from "preact/hooks";

interface ToastProps {
  message: string;
  type?: "error" | "success" | "info";
  duration?: number;
  onClose?: () => void;
}

export function Toast({
  message,
  type = "info",
  duration = 3400,
  onClose,
}: ToastProps) {
  const isVisible = useSignal(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      isVisible.value = false;
      if (onClose) setTimeout(onClose, 260);
    }, duration);

    return () => clearTimeout(timer);
  }, []);

  if (!isVisible.value) return null;

  // Warm rose/coral for errors (never harsh alarm red), phosphor mint for success,
  // sunset pink/peach for info.
  const borderColor = type === "error"
    ? "#FF8C7A"
    : type === "success"
    ? "#4ADE80"
    : "var(--crt-accent, #FF6B9D)";

  const tagLabel = type === "error" ? "ERR" : type === "success" ? "OK" : "SYS";

  return (
    <div
      class="pointer-events-auto animate-toast-in w-full max-w-md"
      role="status"
      aria-live="polite"
    >
      <div
        class="px-3.5 py-2.5 border-2 rounded-xl font-mono text-xs sm:text-sm font-bold flex items-center justify-between gap-3"
        style={`background: rgba(10, 11, 15, 0.94); border-color: ${borderColor}; color: #FFF7EE; box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55), 0 0 16px ${borderColor}40; backdrop-filter: blur(8px);`}
      >
        <div class="flex items-center gap-2 min-w-0">
          <span
            class="px-1.5 py-0.5 rounded text-[10px] font-black tracking-wider shrink-0"
            style={`background-color: ${borderColor}; color: #0A0B0F;`}
          >
            {tagLabel}
          </span>
          <span class="truncate">{message}</span>
        </div>
        <button
          type="button"
          onClick={() => {
            isVisible.value = false;
            if (onClose) setTimeout(onClose, 220);
          }}
          class="w-6 h-6 rounded flex items-center justify-center opacity-75 hover:opacity-100 hover:bg-white/10 transition-all shrink-0"
          aria-label="Close notification"
        >
          ✕
        </button>
      </div>
    </div>
  );
}

interface ToastMessage {
  id: number;
  message: string;
  type: "error" | "success" | "info";
}

export const toastMessages = signal<ToastMessage[]>([]);

export function ToastContainer() {
  if (toastMessages.value.length === 0) return null;
  return (
    <div class="fixed top-4 left-1/2 -translate-x-1/2 z-[10050] pointer-events-none flex flex-col items-center gap-2 w-[92vw] max-w-md">
      {toastMessages.value.map((toast) => (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          onClose={() => {
            toastMessages.value = toastMessages.value.filter((t) =>
              t.id !== toast.id
            );
          }}
        />
      ))}
    </div>
  );
}

let toastIdCounter = 0;
let lastToastKey = "";
let lastToastAt = 0;

export function showToast(
  message: string,
  type: "error" | "success" | "info" = "info",
) {
  const now = Date.now();
  const dedupeKey = `${type}:${message}`;
  if (dedupeKey === lastToastKey && now - lastToastAt < 1200) {
    return;
  }
  lastToastKey = dedupeKey;
  lastToastAt = now;

  const id = ++toastIdCounter;
  toastMessages.value = [...toastMessages.value.slice(-2), {
    id,
    message,
    type,
  }];
}
