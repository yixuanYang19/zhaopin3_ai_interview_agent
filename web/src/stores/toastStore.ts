import { create } from "zustand";

export type ToastKind = "success" | "error" | "info" | "warning";
export interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
  duration: number;
}

interface ToastState {
  toasts: ToastItem[];
  push: (kind: ToastKind, message: string, duration?: number) => void;
  remove: (id: number) => void;
}

let seed = 0;

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (kind, message, duration = 3200) => {
    const id = ++seed;
    set((s) => ({ toasts: [...s.toasts, { id, kind, message, duration }] }));
    if (duration > 0) {
      window.setTimeout(() => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
      }, duration);
    }
  },
  remove: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

// 便捷的命令式 API
export const toast = {
  success: (msg: string) => useToastStore.getState().push("success", msg),
  error: (msg: string) => useToastStore.getState().push("error", msg),
  info: (msg: string) => useToastStore.getState().push("info", msg),
  warning: (msg: string) => useToastStore.getState().push("warning", msg),
};
