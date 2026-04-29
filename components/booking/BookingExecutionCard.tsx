"use client";

import Link from "next/link";
import { ExternalLink, TerminalSquare } from "lucide-react";
import { BookingDebugInfo } from "@/types";

export function BookingExecutionCard({
  debug,
  handoffUrl,
}: {
  debug: BookingDebugInfo | null;
  handoffUrl?: string | null;
}) {
  if (!debug) {
    return null;
  }

  const badgeStyles = {
    simulation: "bg-blue-100 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400",
    live_agent: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400",
    partner_handoff: "bg-amber-100 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400",
  }[debug.executionMode];
  const modeLabel = {
    simulation: "simulation only",
    live_agent: "live agent",
    partner_handoff: "partner handoff",
  }[debug.executionMode];

  return (
    <div className="rounded-2xl border border-surface-200/70 bg-surface-50/80 p-4 text-left dark:border-surface-800 dark:bg-surface-950/60">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-surface-800/45 dark:text-surface-200/45">Execution</p>
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] ${badgeStyles}`}>
          {modeLabel}
        </span>
      </div>

      <p className="mt-2 text-sm text-surface-800/70 dark:text-surface-200/70">{debug.note}</p>

      <div className="mt-3 grid gap-2 text-xs text-surface-800/55 dark:text-surface-200/55">
        <div className="flex items-center justify-between gap-3">
          <span>Request ID</span>
          <span className="font-mono text-[11px]">{debug.requestId}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span>Outbound request sent</span>
          <span>{debug.outboundAttempted ? "Yes" : "No"}</span>
        </div>
        {debug.outboundMethod ? (
          <div className="flex items-center justify-between gap-3">
            <span>Outbound method</span>
            <span>{debug.outboundMethod.replaceAll("_", " ")}</span>
          </div>
        ) : null}
        {debug.outboundTarget ? (
          <div className="flex items-center justify-between gap-3">
            <span>Outbound target</span>
            <span className="max-w-[220px] truncate text-right">{debug.outboundTarget}</span>
          </div>
        ) : null}
        <div className="flex items-center justify-between gap-3">
          <span>Server terminal log</span>
          <span>{debug.terminalLogged ? "Enabled" : "Off"}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span>Browser console log</span>
          <span>{debug.browserConsoleSuggested ? "Enabled" : "Off"}</span>
        </div>
      </div>

      {debug.executionMode === "partner_handoff" && (handoffUrl || debug.outboundTarget) ? (
        <Link
          href={handoffUrl ?? debug.outboundTarget ?? "#"}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
        >
          Open partner target <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      ) : (
        <div className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-surface-800/55 dark:text-surface-200/55">
          <TerminalSquare className="h-3.5 w-3.5" />
          Check your browser console and dev terminal for this request ID.
        </div>
      )}
    </div>
  );
}
