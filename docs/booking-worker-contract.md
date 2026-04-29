# Booking Worker Contract

WanderAI does not directly click third-party booking sites inside the Next.js app.
For real site booking, set this in `.env.local`:

```env
WANDERAI_BOOKING_AGENT_WEBHOOK_URL=https://your-browser-worker.example.com/book
```

The worker should run a browser automation session, such as Playwright, Browserbase, or another controlled browser agent.

## Request

WanderAI sends `POST` JSON:

```json
{
  "requestId": "booking-run-abc123",
  "poi": {
    "id": "bcn-6",
    "name": "Can Culleretes",
    "address": "Carrer d'en Quintana, 5",
    "bookingPlatform": "https://culleretes.com/en/"
  },
  "datetime": "2026-05-28T19:00",
  "partySize": 2,
  "traveler": {
    "fullName": "Guest Name",
    "email": "guest@example.com",
    "phone": "+353..."
  },
  "targetUrl": "https://culleretes.com/en/",
  "automationGoal": "book_through_site",
  "rules": {
    "submitIfNoPaymentRequired": true,
    "stopBeforePayment": true,
    "neverEnterCardDetails": true,
    "useTravelerEmailForConfirmation": true
  }
}
```

## Response

Return `confirmed` only if the booking site returns proof.

```json
{
  "status": "confirmed",
  "providerReference": "ABC123",
  "confirmationUrl": "https://booking-site.example/confirmation",
  "notes": "Confirmed for 2 guests at 19:00."
}
```

If the worker submitted a request but no proof exists yet:

```json
{
  "status": "proof_pending",
  "notes": "Request form submitted. Waiting for venue email confirmation."
}
```

If payment, login, captcha, phone-only booking, or another blocker appears:

```json
{
  "status": "action_required",
  "handoffUrl": "https://official-booking-site.example",
  "handoffLabel": "Finish on booking site",
  "notes": "Payment or captcha required, so automation stopped."
}
```

