import { NextRequest, NextResponse } from "next/server";
import { getPoiById } from "@/lib/pois/mock-data";
import { estimateBookingQuote } from "@/lib/bookings/pricing";
import { getBookingAutomationPolicy } from "@/lib/bookings/automation";
import { runAgentManagedBooking } from "@/lib/bookings/live-agent";
import { BookingDebugInfo, TravelerBookingProfile } from "@/types";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const startedAt = new Date().toISOString();
  const requestId = `booking-run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const poi = getPoiById(body.poiId);
  if (!poi) {
    return NextResponse.json({ error: "POI not found" }, { status: 404 });
  }

  const partySize = body.partySize || 2;
  const traveler = (body.traveler ?? {}) as Partial<TravelerBookingProfile>;
  const quote = estimateBookingQuote(poi, partySize);
  const policy = getBookingAutomationPolicy(poi);

  const refNum = "WDR-" + Math.random().toString(36).slice(2, 8).toUpperCase();
  const commonTrace = [
    {
      scope: "booking" as const,
      status: "running" as const,
      title: "Checked booking policy",
      detail:
        policy.mode === "agent_managed"
          ? `${poi.name} can be handled without partner-site payment.`
          : `${poi.name} requires payment on the venue or partner site.`,
    },
    {
      scope: "booking" as const,
      status: "info" as const,
      title: "Prepared traveler details",
      detail: traveler.email
        ? `This booking run is tied to ${traveler.email}${traveler.fullName ? ` for ${traveler.fullName}` : ""}.`
        : "No traveler email was attached to this run.",
    },
  ];

  const agentRun =
    policy.mode === "agent_managed"
      ? await runAgentManagedBooking({
          poi,
          datetime: body.datetime,
          partySize,
          traveler,
          requestId,
          startedAt,
        })
      : null;

  const handoffDebug: BookingDebugInfo | null =
    policy.mode === "user_payment_required"
      ? {
          requestId,
          executionMode: "partner_handoff",
          outboundAttempted: false,
          outboundMethod: "partner_link",
          outboundTarget: policy.handoffUrl ?? null,
          terminalLogged: true,
          browserConsoleSuggested: true,
          startedAt,
          completedAt: new Date().toISOString(),
          note: "WanderAI generated a partner handoff link instead of attempting checkout or payment.",
        }
      : null;

  const status = policy.mode === "user_payment_required" ? "action_required" : agentRun?.status ?? "proof_pending";
  const bookingDebug = handoffDebug ?? agentRun?.debug;
  const handoffUrl = policy.mode === "user_payment_required" ? policy.handoffUrl ?? null : agentRun?.handoffUrl ?? null;
  const handoffLabel = policy.mode === "user_payment_required" ? policy.ctaLabel : agentRun?.handoffLabel ?? null;
  const proofStatus = policy.mode === "user_payment_required" ? "handoff_required" : agentRun?.proofStatus ?? "proof_pending";
  const evidence = policy.mode === "user_payment_required" ? null : agentRun?.evidence ?? null;
  const agentTrace = [
    ...commonTrace,
    ...(policy.mode === "user_payment_required"
      ? [
          {
            scope: "booking" as const,
            status: "info" as const,
            title: "Execution mode: partner handoff",
            detail: "A partner link was prepared, but no external checkout or payment was automated from WanderAI.",
          },
          {
            scope: "booking" as const,
            status: "action_required" as const,
            title: "Prepared payment handoff",
            detail: `Generated a direct link${policy.handoffUrl ? ` for ${policy.handoffUrl}` : ""} and attached it to the trip instead of attempting checkout.`,
          },
        ]
      : agentRun?.trace ?? []),
    {
      scope: "booking" as const,
      status: "info" as const,
      title: "Logged run diagnostics",
      detail: `Server terminal logging is enabled for request ${requestId}. Check your dev terminal or browser console for the full debug payload.`,
    },
  ];

  console.info("[wanderai][booking-server]", {
    requestId,
    poiId: body.poiId,
    poiName: poi.name,
    executionMode: bookingDebug?.executionMode,
    outboundAttempted: bookingDebug?.outboundAttempted,
    outboundMethod: bookingDebug?.outboundMethod,
    outboundTarget: bookingDebug?.outboundTarget,
    status,
    travelerEmail: traveler.email ?? null,
    datetime: body.datetime,
  });

  return NextResponse.json({
    id: `booking-${Date.now()}`,
    status,
    referenceNumber: refNum,
    poiId: body.poiId,
    datetime: body.datetime,
    partySize,
    automationMode: policy.mode,
    amount: quote.total,
    currency: quote.currency,
    serviceFee: quote.serviceFee,
    handoffUrl,
    handoffLabel,
    traveler,
    proofStatus,
    evidence,
    agentTrace,
    bookingDebug,
    message:
      policy.mode === "user_payment_required"
        ? "Payment needs to be completed on the partner site. We saved the stop and generated a handoff link."
        : bookingDebug?.executionMode === "live_agent"
          ? "Live booking attempt saved. Watch the agent log and attach venue proof once it arrives."
          : "Booking attempt saved. Attach provider or email proof once you receive it.",
  });
}

export async function GET(req: NextRequest) {
  return NextResponse.json({ bookings: [] });
}
