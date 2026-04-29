import { POI, TravelerBookingProfile } from "@/types";

export interface VenueBookingEmailInput {
  requestId: string;
  poi: POI;
  datetime: string;
  partySize: number;
  traveler: Partial<TravelerBookingProfile>;
  requestText: string;
  agentNotes: string;
  targetUrl: string;
}

export interface VenueBookingEmailResult {
  sent: boolean;
  recipient?: string | null;
  provider?: "resend";
  providerId?: string | null;
  error?: string;
  missing?: string[];
}

export function resolveVenueBookingEmail(poi: POI) {
  return poi.bookingEmail ?? process.env.WANDERAI_BOOKING_TO_EMAIL ?? null;
}

export async function sendVenueBookingEmail(input: VenueBookingEmailInput): Promise<VenueBookingEmailResult> {
  const recipient = resolveVenueBookingEmail(input.poi);
  const resendApiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.WANDERAI_BOOKING_FROM_EMAIL;
  const missing = [
    !recipient ? "venue recipient email" : null,
    !resendApiKey ? "RESEND_API_KEY" : null,
    !fromEmail ? "WANDERAI_BOOKING_FROM_EMAIL" : null,
  ].filter(Boolean) as string[];

  if (missing.length) {
    return { sent: false, recipient, missing };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [recipient],
        reply_to: input.traveler.email ? [input.traveler.email] : undefined,
        subject: `Reservation request for ${input.partySize} at ${input.poi.name}`,
        text: buildVenueEmailText(input),
      }),
    });
    const data = await response.json().catch(() => null);

    console.info("[wanderai][booking-live-agent:venue-email]", {
      requestId: input.requestId,
      status: response.status,
      ok: response.ok,
      recipient,
      providerId: data?.id ?? null,
    });

    if (!response.ok) {
      return {
        sent: false,
        recipient,
        provider: "resend",
        error: data?.message ?? `Resend responded with ${response.status}`,
      };
    }

    return {
      sent: true,
      recipient,
      provider: "resend",
      providerId: data?.id ?? null,
    };
  } catch (error) {
    console.error("[wanderai][booking-live-agent:venue-email-error]", {
      requestId: input.requestId,
      recipient,
      error,
    });

    return {
      sent: false,
      recipient,
      provider: "resend",
      error: error instanceof Error ? error.message : "Unknown email send error",
    };
  }
}

function buildVenueEmailText(input: VenueBookingEmailInput) {
  return `${input.requestText}

--
Sent by WanderAI on behalf of ${input.traveler.fullName ?? "the traveller"}.
Reply directly to this email thread to confirm, decline, or request changes.

WanderAI request ID: ${input.requestId}
Venue: ${input.poi.name}
Address: ${input.poi.address ?? "Unknown"}
Target/source: ${input.targetUrl}

Agent notes:
${input.agentNotes}`;
}
