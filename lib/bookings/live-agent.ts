import { getBookingTargetUrl } from "@/lib/bookings/automation";
import { resolveVenueBookingEmail, sendVenueBookingEmail } from "@/lib/bookings/email";
import { isLiveBookingMode } from "@/lib/bookings/runtime";
import { AgentTraceStep, BookingDebugInfo, BookingEvidence, BookingProofStatus, POI, TravelerBookingProfile } from "@/types";

interface LiveBookingInput {
  poi: POI;
  datetime: string;
  partySize: number;
  traveler: Partial<TravelerBookingProfile>;
  requestId: string;
  startedAt: string;
}

export interface AgentManagedBookingRun {
  status: "confirmed" | "proof_pending" | "action_required";
  proofStatus: BookingProofStatus;
  evidence: BookingEvidence | null;
  debug: BookingDebugInfo;
  trace: AgentTraceStep[];
  handoffUrl?: string | null;
  handoffLabel?: string | null;
}

export async function runAgentManagedBooking(input: LiveBookingInput): Promise<AgentManagedBookingRun> {
  if (!isLiveBookingMode()) {
    return buildSimulationRun(input);
  }

  return runLiveAgentBooking(input);
}

function buildSimulationRun(input: LiveBookingInput): AgentManagedBookingRun {
  return {
    status: "proof_pending",
    proofStatus: "proof_pending",
    evidence: {
      source: "agent_attempt",
      confirmationEmail: input.traveler.email ?? "",
      notes: "Awaiting provider confirmation or confirmation email evidence.",
    },
    debug: {
      requestId: input.requestId,
      executionMode: "simulation",
      outboundAttempted: false,
      outboundMethod: "none",
      outboundTarget: null,
      terminalLogged: true,
      browserConsoleSuggested: true,
      startedAt: input.startedAt,
      completedAt: new Date().toISOString(),
      note: "Simulation mode is active. No live booking website was contacted for this stop.",
    },
    trace: [
      {
        scope: "booking",
        status: "info",
        title: "Execution mode: simulation",
        detail: "No live reservation request was sent from WanderAI. This run stayed entirely in simulation mode.",
      },
      {
        scope: "booking",
        status: "success",
        title: "Saved simulated booking run",
        detail: "Saved the attempt and left it proof-pending until provider or email confirmation is attached.",
      },
    ],
  };
}

async function runLiveAgentBooking(input: LiveBookingInput): Promise<AgentManagedBookingRun> {
  const targetUrl = getBookingTargetUrl(input.poi);
  const webhookUrl = process.env.WANDERAI_BOOKING_AGENT_WEBHOOK_URL;
  const openAIKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL ?? "gpt-4.1-mini";
  const venueEmail = resolveVenueBookingEmail(input.poi);
  const emailFallbackEnabled = process.env.WANDERAI_ENABLE_VENUE_EMAIL_FALLBACK === "true";
  const envVisibility = {
    hasOpenAIApiKey: Boolean(openAIKey),
    openAIKeyLength: openAIKey?.length ?? 0,
    hasOpenAIModel: Boolean(process.env.OPENAI_MODEL),
    hasWebhook: Boolean(webhookUrl),
    hasVenueEmail: Boolean(venueEmail),
    hasResendApiKey: Boolean(process.env.RESEND_API_KEY),
    hasBookingFromEmail: Boolean(process.env.WANDERAI_BOOKING_FROM_EMAIL),
    emailFallbackEnabled,
  };

  console.info("[wanderai][booking-live-agent:start]", {
    requestId: input.requestId,
    poiId: input.poi.id,
    poiName: input.poi.name,
    targetUrl,
    venueEmail,
    ...envVisibility,
    datetime: input.datetime,
    partySize: input.partySize,
    travelerEmail: input.traveler.email ?? null,
  });

  const baseTrace: AgentTraceStep[] = [
    {
      scope: "booking",
      status: "info",
      title: "Execution mode: live agent",
      detail: "Simulation mode is off. WanderAI will only count this as a real booking attempt if a browser booking worker/webhook handles the booking site.",
    },
    {
      scope: "booking",
      status: "info",
      title: "Resolved booking target",
      detail: `Target prepared: ${targetUrl}`,
    },
    {
      scope: "booking",
      status: venueEmail ? "info" : "action_required",
      title: venueEmail ? "Resolved venue email" : "Venue email missing",
      detail: venueEmail
        ? `Venue email prepared: ${venueEmail}`
        : "No venue email is stored for this place. WanderAI can draft the request, but it needs a venue email, webhook, or official booking form to actually contact the business.",
    },
  ];

  if (webhookUrl) {
    return runWebhookBooking(input, webhookUrl, targetUrl, baseTrace);
  }

  if (openAIKey) {
    return runOpenAIBookingPrep(input, openAIKey, model, targetUrl, baseTrace, emailFallbackEnabled);
  }

  const completedAt = new Date().toISOString();
  console.warn("[wanderai][booking-live-agent:missing-provider]", {
    requestId: input.requestId,
    targetUrl,
    ...envVisibility,
  });

  return {
    status: "action_required",
    proofStatus: "handoff_required",
    evidence: null,
    handoffUrl: targetUrl,
    handoffLabel: "Open booking target",
    debug: {
      requestId: input.requestId,
      executionMode: "live_agent",
      outboundAttempted: false,
      outboundMethod: "none",
      outboundTarget: targetUrl,
      terminalLogged: true,
      browserConsoleSuggested: true,
      startedAt: input.startedAt,
      completedAt,
      note: `Live booking mode is on, but no booking-site worker is configured. Env seen by server: OPENAI_API_KEY=${envVisibility.hasOpenAIApiKey ? `present (${envVisibility.openAIKeyLength} chars)` : "missing"}, OPENAI_MODEL=${envVisibility.hasOpenAIModel ? "present" : "missing"}, WANDERAI_BOOKING_AGENT_WEBHOOK_URL=${envVisibility.hasWebhook ? "present" : "missing"}. Add WANDERAI_BOOKING_AGENT_WEBHOOK_URL and restart npm run dev after editing .env.local.`,
    },
    trace: [
      ...baseTrace,
      {
        scope: "booking",
        status: "action_required",
        title: "Live provider missing",
        detail: `The running server sees WANDERAI_BOOKING_AGENT_WEBHOOK_URL=${envVisibility.hasWebhook ? "present" : "missing"}. Add a browser booking worker webhook to .env.local and restart the dev server.`,
      },
    ],
  };
}

async function runWebhookBooking(
  input: LiveBookingInput,
  webhookUrl: string,
  targetUrl: string,
  baseTrace: AgentTraceStep[]
): Promise<AgentManagedBookingRun> {
  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requestId: input.requestId,
        poi: input.poi,
        datetime: input.datetime,
        partySize: input.partySize,
        traveler: input.traveler,
        targetUrl,
        automationGoal: "book_through_site",
        rules: {
          submitIfNoPaymentRequired: true,
          stopBeforePayment: true,
          neverEnterCardDetails: true,
          useTravelerEmailForConfirmation: true,
        },
      }),
    });
    const text = await response.text();
    const parsed = parseWebhookResponse(text);
    const completedAt = new Date().toISOString();

    console.info("[wanderai][booking-live-agent:webhook]", {
      requestId: input.requestId,
      status: response.status,
      ok: response.ok,
      bodyPreview: text.slice(0, 500),
    });

    if (!response.ok) {
      return liveActionRequired(input, targetUrl, completedAt, "booking_webhook", [
        ...baseTrace,
        {
          scope: "booking",
          status: "error",
          title: "Booking webhook returned an error",
          detail: `Webhook responded with ${response.status}. Open the target manually or check your automation logs.`,
        },
      ]);
    }

    const status = normalizeWebhookStatus(parsed?.status);
    if (status === "action_required") {
      return {
        status: "action_required",
        proofStatus: "handoff_required",
        evidence: null,
        handoffUrl: parsed?.handoffUrl ?? targetUrl,
        handoffLabel: parsed?.handoffLabel ?? "Open booking target",
        debug: {
          requestId: input.requestId,
          executionMode: "live_agent",
          outboundAttempted: true,
          outboundMethod: "booking_webhook",
          outboundTarget: webhookUrl,
          terminalLogged: true,
          browserConsoleSuggested: true,
          startedAt: input.startedAt,
          completedAt,
          note: parsed?.notes ?? "The booking worker could not complete this site automatically and returned an action-required handoff.",
        },
        trace: [
          ...baseTrace,
          {
            scope: "booking",
            status: "action_required",
            title: "Booking worker requested handoff",
            detail: parsed?.notes ?? "Open the booking target manually to finish this reservation.",
          },
        ],
      };
    }

    return {
      status,
      proofStatus: status === "confirmed" ? "confirmed" : "proof_pending",
      evidence: {
        source: status === "confirmed" ? "partner_site" : "agent_attempt",
        confirmationEmail: input.traveler.email ?? "",
        providerReference: parsed?.providerReference,
        notes:
          parsed?.notes ??
          (status === "confirmed"
            ? "Booking worker returned confirmation from the booking site."
            : `Live webhook accepted the booking attempt. Response preview: ${text.slice(0, 240) || "No body returned."}`),
        confirmedAt: status === "confirmed" ? completedAt : undefined,
      },
      debug: {
        requestId: input.requestId,
        executionMode: "live_agent",
        outboundAttempted: true,
        outboundMethod: "booking_webhook",
        outboundTarget: webhookUrl,
        terminalLogged: true,
        browserConsoleSuggested: true,
        startedAt: input.startedAt,
        completedAt,
        note:
          status === "confirmed"
            ? "Live booking mode contacted the booking-site worker and received confirmation proof."
            : "Live booking mode contacted the booking-site worker. Keep this proof-pending until final venue confirmation evidence is attached.",
      },
      trace: [
        ...baseTrace,
        {
          scope: "booking",
          status: status === "confirmed" ? "success" : "info",
          title: status === "confirmed" ? "Booking site returned confirmation" : "Booking worker accepted the attempt",
          detail:
            parsed?.notes ??
            (status === "confirmed"
              ? "The booking worker returned confirmation evidence from the site."
              : "The configured booking connector responded successfully. Attach final venue proof when it arrives."),
        },
      ],
    };
  } catch (error) {
    const completedAt = new Date().toISOString();
    console.error("[wanderai][booking-live-agent:webhook-error]", {
      requestId: input.requestId,
      error,
    });

    return liveActionRequired(input, targetUrl, completedAt, "booking_webhook", [
      ...baseTrace,
      {
        scope: "booking",
        status: "error",
        title: "Booking webhook failed",
        detail: "The live webhook request failed before it could accept the attempt. Check your terminal logs for the request ID.",
      },
    ]);
  }
}

async function runOpenAIBookingPrep(
  input: LiveBookingInput,
  apiKey: string,
  model: string,
  targetUrl: string,
  baseTrace: AgentTraceStep[],
  emailFallbackEnabled: boolean
): Promise<AgentManagedBookingRun> {
  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        instructions:
          "You are WanderAI's booking operations agent. Do not claim a reservation is confirmed unless a venue or booking connector has returned proof. For no-upfront-payment restaurants/cafes/nightlife, prepare the exact live booking attempt details, identify missing information, and produce concise operator notes.",
        input: [
          {
            role: "user",
            content: [
              {
                type: "input_text",
                text: buildOpenAIBookingPrompt(input, targetUrl),
              },
            ],
          },
        ],
      }),
    });
    const data = await response.json();
    const completedAt = new Date().toISOString();
    const agentText = extractOpenAIText(data) ?? "OpenAI returned no text output.";
    const requestText = buildReservationRequestText(input);

    console.info("[wanderai][booking-live-agent:openai]", {
      requestId: input.requestId,
      status: response.status,
      ok: response.ok,
      model,
      targetUrl,
      agentText,
    });

    if (!response.ok) {
      return liveActionRequired(input, targetUrl, completedAt, "openai_responses", [
        ...baseTrace,
        {
          scope: "booking",
          status: "error",
          title: "OpenAI live agent call failed",
          detail: `OpenAI responded with ${response.status}. Check the server terminal for the request ID.`,
        },
      ]);
    }

    if (!emailFallbackEnabled) {
      return {
        status: "action_required",
        proofStatus: "handoff_required",
        evidence: null,
        handoffUrl: targetUrl,
        handoffLabel: "Open booking target",
        debug: {
          requestId: input.requestId,
          executionMode: "live_agent",
          outboundAttempted: true,
          outboundMethod: "openai_responses",
          outboundTarget: "https://api.openai.com/v1/responses",
          terminalLogged: true,
          browserConsoleSuggested: true,
          startedAt: input.startedAt,
          completedAt: new Date().toISOString(),
          note: "OpenAI prepared the booking instructions, but no booking-site worker is configured. The booking site was not opened or submitted, so no business confirmation email should be expected yet.",
        },
        trace: [
          ...baseTrace,
          {
            scope: "booking",
            status: "success",
            title: "OpenAI prepared booking instructions",
            detail: agentText.slice(0, 500),
          },
          {
            scope: "booking",
            status: "action_required",
            title: "Booking-site worker missing",
            detail: "Set WANDERAI_BOOKING_AGENT_WEBHOOK_URL to a browser automation worker that can open the booking site, fill the form, and stop before payment.",
          },
        ],
      };
    }

    const emailResult = await sendVenueBookingEmail({
      requestId: input.requestId,
      poi: input.poi,
      datetime: input.datetime,
      partySize: input.partySize,
      traveler: input.traveler,
      requestText,
      agentNotes: agentText,
      targetUrl,
    });

    if (!emailResult.sent) {
      console.warn("[wanderai][booking-live-agent:venue-email-not-sent]", {
        requestId: input.requestId,
        recipient: emailResult.recipient ?? null,
        missing: emailResult.missing ?? [],
        error: emailResult.error ?? null,
      });

      return {
        status: "action_required",
        proofStatus: "handoff_required",
        evidence: null,
        handoffUrl: targetUrl,
        handoffLabel: "Open booking target",
        debug: {
          requestId: input.requestId,
          executionMode: "live_agent",
          outboundAttempted: true,
          outboundMethod: "openai_responses",
          outboundTarget: "https://api.openai.com/v1/responses",
          terminalLogged: true,
          browserConsoleSuggested: true,
          startedAt: input.startedAt,
          completedAt: new Date().toISOString(),
          note: `OpenAI prepared the reservation request, but no venue email was sent. Missing: ${(emailResult.missing ?? []).join(", ") || emailResult.error || "email sender configuration"}. Add a venue bookingEmail plus RESEND_API_KEY and WANDERAI_BOOKING_FROM_EMAIL, or open the official booking target manually.`,
        },
        trace: [
          ...baseTrace,
          {
            scope: "booking",
            status: "success",
            title: "OpenAI live agent prepared the request",
            detail: agentText.slice(0, 500),
          },
          {
            scope: "booking",
            status: "action_required",
            title: "Venue email not sent",
            detail: `Missing: ${(emailResult.missing ?? []).join(", ") || emailResult.error || "email sender configuration"}. The business has not been contacted yet.`,
          },
        ],
      };
    }

    return {
      status: "proof_pending",
      proofStatus: "proof_pending",
      evidence: {
        source: "venue_email",
        confirmationEmail: input.traveler.email ?? "",
        notes: `Reservation request email sent to ${emailResult.recipient}. Provider: ${emailResult.provider}${emailResult.providerId ? ` (${emailResult.providerId})` : ""}. Awaiting venue reply/confirmation.`,
      },
      debug: {
        requestId: input.requestId,
        executionMode: "live_agent",
        outboundAttempted: true,
        outboundMethod: "venue_email",
        outboundTarget: emailResult.recipient ?? null,
        terminalLogged: true,
        browserConsoleSuggested: true,
        startedAt: input.startedAt,
        completedAt: new Date().toISOString(),
        note: `Live booking mode emailed the venue at ${emailResult.recipient}. This is proof-pending until the business replies with confirmation or a reference.`,
      },
      trace: [
        ...baseTrace,
        {
          scope: "booking",
          status: "success",
          title: "OpenAI live agent returned operator notes",
          detail: agentText.slice(0, 500),
        },
        {
          scope: "booking",
          status: "success",
          title: "Reservation email sent to venue",
          detail: `Sent to ${emailResult.recipient}. Replies should go to ${input.traveler.email ?? "the traveller email on the request"}.`,
        },
        {
          scope: "booking",
          status: "info",
          title: "Awaiting confirmation proof",
          detail: "No payment was attempted. Keep this booking proof-pending until a venue email, reference, or webhook confirmation is attached.",
        },
      ],
    };
  } catch (error) {
    const completedAt = new Date().toISOString();
    console.error("[wanderai][booking-live-agent:openai-error]", {
      requestId: input.requestId,
      error,
    });

    return liveActionRequired(input, targetUrl, completedAt, "openai_responses", [
      ...baseTrace,
      {
        scope: "booking",
        status: "error",
        title: "OpenAI live agent request failed",
        detail: "The live agent request failed before it could return notes. Check your terminal logs for the request ID.",
      },
    ]);
  }
}

interface BookingWorkerResponse {
  status?: "confirmed" | "proof_pending" | "action_required";
  providerReference?: string;
  confirmationUrl?: string;
  handoffUrl?: string;
  handoffLabel?: string;
  notes?: string;
}

function parseWebhookResponse(text: string): BookingWorkerResponse | null {
  try {
    return JSON.parse(text) as BookingWorkerResponse;
  } catch {
    return null;
  }
}

function normalizeWebhookStatus(status: BookingWorkerResponse["status"]) {
  if (status === "confirmed" || status === "action_required") {
    return status;
  }

  return "proof_pending";
}

function liveActionRequired(
  input: LiveBookingInput,
  targetUrl: string,
  completedAt: string,
  outboundMethod: BookingDebugInfo["outboundMethod"],
  trace: AgentTraceStep[]
): AgentManagedBookingRun {
  return {
    status: "action_required",
    proofStatus: "handoff_required",
    evidence: null,
    handoffUrl: targetUrl,
    handoffLabel: "Open booking target",
    debug: {
      requestId: input.requestId,
      executionMode: "live_agent",
      outboundAttempted: true,
      outboundMethod,
      outboundTarget: targetUrl,
      terminalLogged: true,
      browserConsoleSuggested: true,
      startedAt: input.startedAt,
      completedAt,
      note: "Live booking mode attempted the external agent path but could not produce confirmation. Use the booking target link to finish manually.",
    },
    trace,
  };
}

function buildOpenAIBookingPrompt(input: LiveBookingInput, targetUrl: string) {
  return `Prepare a live no-payment reservation attempt for WanderAI.

Venue: ${input.poi.name}
Category: ${input.poi.category}
Address: ${input.poi.address ?? "Unknown"}
Target URL/search: ${targetUrl}
Date/time: ${input.datetime}
Party size: ${input.partySize}
Traveler name: ${input.traveler.fullName ?? "Missing"}
Traveler email: ${input.traveler.email ?? "Missing"}
Traveler phone: ${input.traveler.phone ?? "Missing"}
Special requests: ${input.traveler.specialRequests ?? "None"}

Return concise operator notes with:
- whether enough information exists to request the reservation,
- the exact reservation request text,
- what proof should be expected next.

Do not say the venue is confirmed unless proof exists.`;
}

function buildReservationRequestText(input: LiveBookingInput) {
  return `Hello,

I would like to request a reservation at ${input.poi.name}.

Date/time: ${input.datetime}
Party size: ${input.partySize}
Guest name: ${input.traveler.fullName ?? ""}
Email: ${input.traveler.email ?? ""}
Phone: ${input.traveler.phone ?? ""}
Special requests: ${input.traveler.specialRequests || "None"}

Please confirm availability and send booking confirmation if available.

Thank you.`;
}

function extractOpenAIText(response: any) {
  if (typeof response?.output_text === "string" && response.output_text.trim()) {
    return response.output_text.trim();
  }

  const text = response?.output
    ?.flatMap((item: any) => item.content ?? [])
    ?.filter((content: any) => content.type === "output_text")
    ?.map((content: any) => content.text)
    ?.join("\n")
    ?.trim();

  return text || null;
}
