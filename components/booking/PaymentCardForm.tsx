"use client";

interface PaymentDetails {
  cardholderName: string;
  cardNumber: string;
  expiry: string;
  cvc: string;
}

export function PaymentCardForm({
  values,
  onChange,
}: {
  values: PaymentDetails;
  onChange: (field: keyof PaymentDetails, value: string) => void;
}) {
  return (
    <div className="space-y-4 rounded-2xl border border-surface-200/70 bg-surface-50/80 p-4 dark:border-surface-800 dark:bg-surface-950/60">
      <div>
        <p className="font-semibold text-sm">Payment details</p>
        <p className="mt-1 text-xs text-surface-800/50 dark:text-surface-200/50">Demo checkout only. No real card is charged.</p>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-surface-800/60 dark:text-surface-200/60">Cardholder name</label>
        <input
          value={values.cardholderName}
          onChange={(event) => onChange("cardholderName", event.target.value)}
          placeholder="Alex Traveler"
          className="w-full rounded-xl bg-white px-3 py-2.5 text-sm outline-none ring-1 ring-surface-200 focus:ring-2 focus:ring-brand-500/30 dark:bg-surface-900 dark:ring-surface-800"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-surface-800/60 dark:text-surface-200/60">Card number</label>
        <input
          value={values.cardNumber}
          onChange={(event) => onChange("cardNumber", formatCardNumber(event.target.value))}
          inputMode="numeric"
          placeholder="4242 4242 4242 4242"
          className="w-full rounded-xl bg-white px-3 py-2.5 text-sm outline-none ring-1 ring-surface-200 focus:ring-2 focus:ring-brand-500/30 dark:bg-surface-900 dark:ring-surface-800"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-surface-800/60 dark:text-surface-200/60">Expiry</label>
          <input
            value={values.expiry}
            onChange={(event) => onChange("expiry", formatExpiry(event.target.value))}
            inputMode="numeric"
            placeholder="08/28"
            className="w-full rounded-xl bg-white px-3 py-2.5 text-sm outline-none ring-1 ring-surface-200 focus:ring-2 focus:ring-brand-500/30 dark:bg-surface-900 dark:ring-surface-800"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-surface-800/60 dark:text-surface-200/60">CVC</label>
          <input
            value={values.cvc}
            onChange={(event) => onChange("cvc", event.target.value.replace(/\D/g, "").slice(0, 4))}
            inputMode="numeric"
            placeholder="123"
            className="w-full rounded-xl bg-white px-3 py-2.5 text-sm outline-none ring-1 ring-surface-200 focus:ring-2 focus:ring-brand-500/30 dark:bg-surface-900 dark:ring-surface-800"
          />
        </div>
      </div>
    </div>
  );
}

export function isPaymentDetailsComplete(values: PaymentDetails) {
  return Boolean(
    values.cardholderName.trim() &&
      values.cardNumber.replace(/\s/g, "").length >= 16 &&
      values.expiry.length === 5 &&
      values.cvc.length >= 3
  );
}

export type { PaymentDetails };

function formatCardNumber(value: string) {
  return value
    .replace(/\D/g, "")
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatExpiry(value: string) {
  const cleaned = value.replace(/\D/g, "").slice(0, 4);
  if (cleaned.length < 3) {
    return cleaned;
  }

  return `${cleaned.slice(0, 2)}/${cleaned.slice(2)}`;
}
