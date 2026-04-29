"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Calendar, Check, Clock, ExternalLink, Mail, ShieldCheck, Users, Wallet } from "lucide-react";
import { getTripBookings, getTripById, useTripStore } from "@/stores/trip-store";
import { formatMoney } from "@/lib/bookings/pricing";

interface ProofDraft {
  providerReference: string;
  confirmationEmail: string;
  emailSubject: string;
  notes: string;
}

function getInitialDraft(booking: ReturnType<typeof getTripBookings>[number]): ProofDraft {
  return {
    providerReference: booking.evidence?.providerReference ?? booking.referenceNumber ?? "",
    confirmationEmail: booking.evidence?.confirmationEmail ?? booking.traveler?.email ?? "",
    emailSubject: booking.evidence?.emailSubject ?? "",
    notes: booking.evidence?.notes ?? "",
  };
}

function getStatusMeta(status: string) {
  switch (status) {
    case "confirmed":
      return {
        label: "confirmed",
        className: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
      };
    case "action_required":
      return {
        label: "payment needed",
        className: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
      };
    case "proof_pending":
      return {
        label: "proof pending",
        className: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
      };
    default:
      return {
        label: status.replace("_", " "),
        className: "bg-surface-100 text-surface-700 dark:bg-surface-800 dark:text-surface-200",
      };
  }
}

export default function BookingsPage() {
  const params = useParams();
  const tripId = params.tripId as string;
  const ensureTrip = useTripStore((state) => state.ensureTrip);
  const attachBookingEvidence = useTripStore((state) => state.attachBookingEvidence);
  const trip = useTripStore((state) => getTripById(state.trips, tripId));
  const bookings = getTripBookings(trip);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, ProofDraft>>({});

  useEffect(() => {
    ensureTrip(tripId);
  }, [ensureTrip, tripId]);

  const updateDraft = (bookingId: string, field: keyof ProofDraft, value: string) => {
    setDrafts((current) => ({
      ...current,
      [bookingId]: {
        ...(current[bookingId] ?? {
          providerReference: "",
          confirmationEmail: "",
          emailSubject: "",
          notes: "",
        }),
        [field]: value,
      },
    }));
  };

  const openEditor = (booking: ReturnType<typeof getTripBookings>[number]) => {
    setDrafts((current) => ({
      ...current,
      [booking.id]: current[booking.id] ?? getInitialDraft(booking),
    }));
    setEditingId(booking.id);
  };

  const saveProof = (booking: ReturnType<typeof getTripBookings>[number]) => {
    const draft = drafts[booking.id] ?? getInitialDraft(booking);
    const hasProof = draft.providerReference.trim() || draft.emailSubject.trim() || draft.notes.trim();
    if (!hasProof) {
      return;
    }

    attachBookingEvidence(tripId, booking.id, {
      status: "confirmed",
      proofStatus: "confirmed",
      referenceNumber: draft.providerReference.trim() || booking.referenceNumber,
      evidence: {
        source: booking.status === "action_required" ? "partner_site" : "manual_email",
        providerReference: draft.providerReference.trim(),
        confirmationEmail: draft.confirmationEmail.trim(),
        emailSubject: draft.emailSubject.trim(),
        notes: draft.notes.trim(),
        confirmedAt: new Date().toISOString(),
      },
    });
    setEditingId(null);
  };

  return (
    <div className="min-h-screen bg-surface-50 dark:bg-surface-950">
      <nav className="flex items-center gap-3 border-b border-surface-200 bg-white px-6 py-4 dark:border-surface-800 dark:bg-surface-900">
        <Link href={`/trip/${params.tripId}`} className="rounded-lg p-1 hover:bg-surface-100 dark:hover:bg-surface-800"><ArrowLeft className="h-5 w-5" /></Link>
        <h1 className="font-display font-bold text-lg">Bookings</h1>
      </nav>
      <main className="mx-auto max-w-2xl px-6 py-12">
        {!bookings.length ? (
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface-100 dark:bg-surface-800">
              <Check className="h-8 w-8 text-surface-800/30" />
            </div>
            <h2 className="font-display font-bold text-xl">No bookings yet</h2>
            <p className="mt-2 text-sm text-surface-800/50 dark:text-surface-200/50">Add stops to your journey and tap &quot;Book&quot; to start a proof-aware reservation flow.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => {
              const statusMeta = getStatusMeta(booking.status);
              const draft = drafts[booking.id] ?? getInitialDraft(booking);
              const canConfirm = Boolean(draft.providerReference.trim() || draft.emailSubject.trim() || draft.notes.trim());

              return (
                <div key={booking.id} className="rounded-2xl border border-surface-200/60 bg-white p-5 shadow-sm dark:border-surface-800 dark:bg-surface-900">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-xl font-bold">{booking.poi.name}</h2>
                      <p className="text-sm text-surface-800/50 dark:text-surface-200/50">{booking.journeyTitle}</p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wide ${statusMeta.className}`}>
                      {statusMeta.label}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-4 text-sm text-surface-800/60 dark:text-surface-200/60">
                    <span className="inline-flex items-center gap-1.5"><Calendar className="h-4 w-4" />{booking.datetime.slice(0, 10)}</span>
                    <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" />{booking.datetime.slice(11, 16)}</span>
                    <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4" />{booking.partySize} guests</span>
                    {booking.amount ? <span className="inline-flex items-center gap-1.5"><Wallet className="h-4 w-4" />{formatMoney(booking.amount, booking.currency ?? "EUR")}</span> : null}
                    {booking.traveler?.email ? <span className="inline-flex items-center gap-1.5"><Mail className="h-4 w-4" />{booking.traveler.email}</span> : null}
                  </div>

                  <div className="mt-4 rounded-2xl border border-surface-200/70 bg-surface-50/80 p-4 dark:border-surface-800 dark:bg-surface-950/60">
                    <div className="flex items-center gap-2 text-brand-600">
                      <ShieldCheck className="h-4 w-4" />
                      <p className="text-xs font-semibold uppercase tracking-[0.18em]">Proof Status</p>
                    </div>
                    <p className="mt-2 text-sm text-surface-800/70 dark:text-surface-200/70">
                      {booking.status === "confirmed"
                        ? "This booking has evidence attached, so you can treat it as properly locked in."
                        : booking.status === "action_required"
                          ? "Finish the provider checkout, then attach the confirmation details here."
                          : `This stop is only proof-pending right now. Watch ${booking.traveler?.email || "your confirmation inbox"} and attach the evidence once it lands.`}
                    </p>
                    {booking.referenceNumber ? <p className="mt-3 text-sm font-medium text-brand-600 dark:text-brand-400">Reference: {booking.referenceNumber}</p> : null}
                    {booking.evidence?.confirmedAt ? (
                      <p className="mt-2 text-xs text-surface-800/50 dark:text-surface-200/50">Confirmed on {booking.evidence.confirmedAt.slice(0, 10)}</p>
                    ) : null}
                  </div>

                  {booking.handoffUrl ? (
                    <Link href={booking.handoffUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex">
                      <span className="inline-flex items-center gap-2 rounded-full bg-surface-100 px-3 py-2 text-xs font-semibold text-surface-800 transition hover:bg-surface-200 dark:bg-surface-800 dark:text-surface-100 dark:hover:bg-surface-700">
                        Open payment link <ExternalLink className="h-3.5 w-3.5" />
                      </span>
                    </Link>
                  ) : null}

                  {booking.status !== "confirmed" ? (
                    <div className="mt-4">
                      {editingId === booking.id ? (
                        <div className="space-y-4 rounded-2xl border border-surface-200/70 p-4 dark:border-surface-800">
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                              <label className="mb-1 block text-xs font-medium text-surface-800/60 dark:text-surface-200/60">Provider reference</label>
                              <input
                                value={draft.providerReference}
                                onChange={(event) => updateDraft(booking.id, "providerReference", event.target.value)}
                                placeholder="Reservation code or booking number"
                                className="w-full rounded-xl bg-surface-100 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand-500/30 dark:bg-surface-800"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-xs font-medium text-surface-800/60 dark:text-surface-200/60">Confirmation email</label>
                              <input
                                type="email"
                                value={draft.confirmationEmail}
                                onChange={(event) => updateDraft(booking.id, "confirmationEmail", event.target.value)}
                                placeholder="Inbox that received the confirmation"
                                className="w-full rounded-xl bg-surface-100 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand-500/30 dark:bg-surface-800"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-medium text-surface-800/60 dark:text-surface-200/60">Email subject or provider note</label>
                            <input
                              value={draft.emailSubject}
                              onChange={(event) => updateDraft(booking.id, "emailSubject", event.target.value)}
                              placeholder="Your table at Nomad Coffee Lab is confirmed"
                              className="w-full rounded-xl bg-surface-100 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand-500/30 dark:bg-surface-800"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-medium text-surface-800/60 dark:text-surface-200/60">Proof notes</label>
                            <textarea
                              value={draft.notes}
                              onChange={(event) => updateDraft(booking.id, "notes", event.target.value)}
                              rows={3}
                              placeholder="Paste anything useful from the email or confirmation page."
                              className="w-full rounded-xl bg-surface-100 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand-500/30 dark:bg-surface-800"
                            />
                          </div>

                          {!canConfirm ? (
                            <p className="text-xs text-amber-600 dark:text-amber-400">Add a provider reference, email subject, or note before marking this booking as confirmed.</p>
                          ) : null}

                          <div className="flex gap-3">
                            <button className="flex-1 rounded-xl bg-surface-100 px-4 py-2.5 text-sm font-medium text-surface-900 transition hover:bg-surface-200 dark:bg-surface-800 dark:text-white dark:hover:bg-surface-700" onClick={() => setEditingId(null)}>
                              Cancel
                            </button>
                            <button className="flex-1 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600 disabled:opacity-50" disabled={!canConfirm} onClick={() => saveProof(booking)}>
                              Mark As Confirmed
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button className="rounded-full bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600" onClick={() => openEditor(booking)}>
                          {booking.status === "action_required" ? "Add Partner Confirmation" : "Attach Email Proof"}
                        </button>
                      )}
                    </div>
                  ) : booking.evidence ? (
                    <div className="mt-4 rounded-2xl border border-green-200/70 bg-green-50/70 p-4 dark:border-green-900/40 dark:bg-green-900/10">
                      <p className="text-sm font-semibold text-green-700 dark:text-green-400">Confirmation evidence attached</p>
                      {booking.evidence.providerReference ? <p className="mt-2 text-sm text-surface-800/70 dark:text-surface-200/70">Provider reference: {booking.evidence.providerReference}</p> : null}
                      {booking.evidence.emailSubject ? <p className="mt-1 text-sm text-surface-800/70 dark:text-surface-200/70">Email subject: {booking.evidence.emailSubject}</p> : null}
                      {booking.evidence.notes ? <p className="mt-1 text-sm text-surface-800/70 dark:text-surface-200/70">{booking.evidence.notes}</p> : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
