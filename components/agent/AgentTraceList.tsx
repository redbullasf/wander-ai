"use client";

import { AgentTraceStep } from "@/types";
import { AlertTriangle, CheckCircle2, CircleDashed, Info } from "lucide-react";

export function AgentTraceList({
  items,
  emptyLabel = "No agent activity yet.",
}: {
  items: AgentTraceStep[];
  emptyLabel?: string;
}) {
  if (!items.length) {
    return (
      <div className="rounded-2xl border border-dashed border-surface-200 p-4 text-sm text-surface-800/45 dark:border-surface-800 dark:text-surface-200/45">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div key={`${item.title}-${index}-${item.detail}`} className="rounded-2xl border border-surface-200/70 bg-white/80 p-4 dark:border-surface-800 dark:bg-surface-900/70">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 text-brand-600">{getStatusIcon(item.status)}</div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-surface-900 dark:text-surface-50">{item.title}</p>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] ${getStatusClassName(item.status)}`}>
                  {item.status === "action_required" ? "handoff" : item.status}
                </span>
                <span className="rounded-full bg-surface-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-surface-800/55 dark:bg-surface-800 dark:text-surface-200/55">
                  {item.scope}
                </span>
              </div>
              <p className="mt-1 text-sm text-surface-800/60 dark:text-surface-200/60">{item.detail}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function getStatusIcon(status: AgentTraceStep["status"]) {
  switch (status) {
    case "running":
      return <CircleDashed className="h-4 w-4" />;
    case "success":
      return <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />;
    case "action_required":
      return <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />;
    case "error":
      return <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400" />;
    case "info":
    default:
      return <Info className="h-4 w-4" />;
  }
}

function getStatusClassName(status: AgentTraceStep["status"]) {
  switch (status) {
    case "running":
      return "bg-blue-100 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400";
    case "success":
      return "bg-green-100 text-green-700 dark:bg-green-950/30 dark:text-green-400";
    case "action_required":
      return "bg-amber-100 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400";
    case "error":
      return "bg-red-100 text-red-700 dark:bg-red-950/30 dark:text-red-400";
    case "info":
    default:
      return "bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300";
  }
}
