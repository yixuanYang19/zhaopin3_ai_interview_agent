import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { CheckCircle2, Info, XCircle, AlertTriangle } from "lucide-react";

type BadgeTone = "brand" | "green" | "amber" | "rose" | "slate" | "cyan";

const tones: Record<BadgeTone, string> = {
  brand: "bg-brand-50 text-brand-700 ring-brand-100",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  amber: "bg-amber-50 text-amber-700 ring-amber-100",
  rose: "bg-rose-50 text-rose-700 ring-rose-100",
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
  cyan: "bg-cyan-50 text-cyan-700 ring-cyan-100",
};

export function Badge({
  tone = "slate",
  children,
  className,
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "chip ring-1 ring-inset",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

const iconByTone: Record<string, ReactNode> = {
  green: <CheckCircle2 className="h-4 w-4 text-emerald-500" />,
  rose: <XCircle className="h-4 w-4 text-rose-500" />,
  amber: <AlertTriangle className="h-4 w-4 text-amber-500" />,
  slate: <Info className="h-4 w-4 text-slate-400" />,
};

export function ResultBadge({
  tone,
  children,
}: {
  tone: "green" | "rose" | "amber" | "slate";
  children: ReactNode;
}) {
  return (
    <Badge tone={tone}>
      {iconByTone[tone]}
      {children}
    </Badge>
  );
}
