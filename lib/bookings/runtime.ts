export type BookingRuntimeMode = "simulation" | "live";

export function getBookingRuntimeMode(): BookingRuntimeMode {
  const publicMode = process.env.NEXT_PUBLIC_WANDERAI_BOOKING_MODE;
  const serverMode = typeof window === "undefined" ? process.env.WANDERAI_BOOKING_MODE : undefined;
  const mode = (publicMode ?? serverMode ?? "").toLowerCase();

  return mode === "live" ? "live" : "simulation";
}

export function isLiveBookingMode() {
  return getBookingRuntimeMode() === "live";
}
