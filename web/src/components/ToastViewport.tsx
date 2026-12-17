import { useToastStore, type ToastKind } from "@/stores/toastStore";
import { CheckCircle2, Info, XCircle, AlertTriangle, X } from "lucide-react";
import { cn } from "@/lib/utils";

const iconFor: Record<ToastKind, React.ReactNode> = {
  success: <CheckCircle2 className="h-5 w-5 text-emerald-500" />,
  error: <XCircle className="h-5 w-5 text-rose-500" />,
  info: <Info className="h-5 w-5 text-brand-500" />,
  warning: <AlertTriangle className="h-5 w-5 text-amber-500" />,
};

const ringFor: Record<ToastKind, string> = {
  success: "ring-emerald-100",
  error: "ring-rose-100",
  info: "ring-brand-100",
  warning: "ring-amber-100",
};

export function ToastViewport() {
  const { toasts, remove } = useToastStore();
  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            "pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl bg-white px-4 py-3 shadow-lg ring-1 ring-inset animate-fade-in",
            ringFor[t.kind]
          )}
        >
          <div className="mt-0.5">{iconFor[t.kind]}</div>
          <p className="flex-1 text-sm text-slate-700">{t.message}</p>
          <button
            onClick={() => remove(t.id)}
            className="text-slate-400 transition hover:text-slate-600"
            aria-label="关闭"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
