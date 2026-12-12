"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { hopstayApi } from "@/lib/hopstay-api";

type BookingMode = "stay" | "ride";
type PaymentMethod = "upi" | "card" | "arrival";

interface BookingModeData {
  backHref: string;
  img: string;
  badge: string;
  rating: string;
  title: string;
  subtitle: string;
  dates: string;
  extraLabel: string;
  extra: string;
  arrivalLabel: string;
  line1Label: string;
  line1Val: string;
  line2Label: string;
  line2Val: string;
  line3Label: string;
  line3Val: string;
  total: string;
  policy: string;
  confirmedSub: string;
  passTitle: string;
  passTime: string;
  passLoc: string;
}

const DATA: Record<BookingMode, BookingModeData> = {
  stay: {
    backHref: "/stays/casa-mariposa-baga",
    img: "https://lh3.googleusercontent.com/aida/ALJJyrAV4ZBvwzsgupampeElnACHXP3mtGkdaWEYGv0y-EKLB26QnJb6p-kN3AqiYDUVOzoTnmQeJ8FECgZYXAxJ3upURynhFbB54ti5zY5QBD1AVISnTr3fEm63vPzBiNrdPmcnTJYyAIcG3zsuTizC6fSQR-TRqHcqEYlLP9IZflzQ8CWyMvQ5zV1A50B1mWcPmgAOVAeeXq-kkHQck8sqGRqnKqCVmVi1PLB-UwtVWhVtlHmUDaF4kNaG",
    badge: "Verified Stay",
    rating: "4.92",
    title: "Laterite Garden Villa",
    subtitle: "Assagao, North Goa · Hosted by Ananya",
    dates: "12 Dec – 14 Dec (2 nights)",
    extraLabel: "Guests",
    extra: "2 guests",
    arrivalLabel: "Pay at property",
    line1Label: "₹4,200 × 2 nights",
    line1Val: "₹8,400",
    line2Label: "Cleaning & linen fee",
    line2Val: "₹450",
    line3Label: "Taxes & platform fee",
    line3Val: "₹570",
    total: "₹9,420",
    policy:
      "Free cancellation before 10 Dec. Stays & local rides are booked independently with zero bundle markups.",
    confirmedSub:
      "Your stay at Laterite Garden Villa is confirmed. Present this DigiLocker pass on arrival.",
    passTitle: "Laterite Garden Villa",
    passTime: "12 Dec · Check-in 2:00 PM · 2 guests",
    passLoc: "Assagao, North Goa · Pass #HOP-84921",
  },
  ride: {
    backHref: "/rides",
    img: "https://lh3.googleusercontent.com/aida/ALJJyrCHlTlao7U3oLOhnm3xJm6XJ-CWCahOnnsi6qbmv2Bu6MVVcXo0vh6DJW-R_SJ7oVjUB2zUqGVJkEkQtZfKzXFnuadWGGXIhqjpCxQf6NCo-mqsk7QXAINjtUz1y_WbrVHTkChBY4SigfxVDr2k4m4Qlxe4cwab_xP5FAREqPxdF1O1S0bz4Q6FM0pB2WugwAXI2BaeqoVuCRJNFPF7RyVwIWsOfry61fu0_J5wRg_PoaobL4mV5Q33_HYC-Pgk",
    badge: "Nearby Scooty",
    rating: "4.88",
    title: "Honda Activa 6G",
    subtitle: "Mapusa Hub · 350m from stay",
    dates: "12 Dec – 14 Dec (2 days)",
    extraLabel: "Gear included",
    extra: "2 ISI helmets",
    arrivalLabel: "Pay at pickup hub",
    line1Label: "₹499 × 2 days",
    line1Val: "₹998",
    line2Label: "2 ISI helmets & basic cover",
    line2Val: "₹150",
    line3Label: "Security deposit",
    line3Val: "₹0",
    total: "₹1,148",
    policy:
      "Zero deposit with DigiLocker KYC. Independent local rental with free pickup cancellation until 11 Dec.",
    confirmedSub:
      "Your Honda Activa 6G is reserved at Mapusa Hub. Show this DigiLocker pass to collect keys.",
    passTitle: "Honda Activa 6G · Pickup",
    passTime: "12 Dec · Pickup 9:00 AM · 2 helmets",
    passLoc: "Mapusa Scooty Hub, North Goa · Pass #HOP-84921",
  },
};

function CheckoutConfirmationContent() {
  const params = useParams<{ bookingId?: string }>();
  const searchParams = useSearchParams();
  const initialMode: BookingMode = searchParams.get("mode") === "ride" ? "ride" : "stay";

  const [bookingMode, setBookingMode] = useState<BookingMode>(initialMode);
  const [payMethod, setPayMethod] = useState<PaymentMethod>("upi");
  const [fullName, setFullName] = useState("Aarav Mehta");
  const [phone, setPhone] = useState("+91 98204 51290");
  const [upiId, setUpiId] = useState("aarav@okicici");
  const [cardNumber, setCardNumber] = useState("4532 •••• •••• 8841");
  const [cardExpiry, setCardExpiry] = useState("08/29");
  const [cardCvv, setCardCvv] = useState("123");
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [digiLockerMasked, setDigiLockerMasked] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const d = DATA[bookingMode];
  const displayBookingId =
    params?.bookingId && params.bookingId !== "demo-booking"
      ? params.bookingId.toUpperCase()
      : "HOP-84921";
  const firstName = fullName.trim().split(/\s+/)[0] || "Aarav";

  async function handleConfirmBooking() {
    setSubmitting(true);
    setCheckoutError(null);
    try {
      const bookingUuid =
        params?.bookingId && /^[0-9a-f-]{36}$/i.test(params.bookingId)
          ? params.bookingId
          : null;
      const dlInit = await hopstayApi.initiateDigiLocker(
        bookingUuid,
        bookingMode === "ride" ? "DRIVING_LICENSE" : "AADHAAR_MASKED"
      );
      const dlDone = await hopstayApi.completeDigiLocker(
        dlInit.verificationId,
        "SANDBOX_AUTH"
      );
      setDigiLockerMasked(dlDone.maskedIdentifier);
      if (bookingUuid) {
        await hopstayApi.confirmPayment(bookingUuid, `cf_pay_${Date.now()}`);
      }
      setIsConfirmed(true);
    } catch {
      // Allow preview confirmation when running without live auth/DB session
      setDigiLockerMasked(
        bookingMode === "ride" ? "DL-XXXX-XXXX8421" : "XXXXXXXX4321"
      );
      setIsConfirmed(true);
    } finally {
      setSubmitting(false);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  }

  return (
    <div className="bg-light-surface text-light-on-surface font-body antialiased min-h-screen">
      {/* Task Flow Header */}
      <header className="sticky top-0 z-30 bg-light-surface/95 backdrop-blur border-b border-light-outline-variant/60">
        <div className="max-w-[1280px] mx-auto px-8 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <Link
              id="back-link"
              href={d.backHref}
              className="h-10 px-3.5 rounded-full bg-light-surface-container-low border border-light-outline-variant/60 flex items-center gap-1.5 text-light-on-surface hover:bg-light-surface-container transition-colors duration-state-change whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              <span className="font-label text-label-md">Back</span>
            </Link>
            <Link href="/" className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-light-primary" />
              <span className="font-headline text-headline-sm text-light-on-surface">Hopstay</span>
            </Link>
          </div>

          {/* Step Progress */}
          <nav
            aria-label="Checkout steps"
            className="hidden sm:flex items-center gap-3 text-label-md font-label"
          >
            <span className="text-light-on-surface-variant">1. Review</span>
            <span className="material-symbols-outlined text-[16px] text-light-outline">
              chevron_right
            </span>
            <span
              id="step-pay-label"
              className={
                isConfirmed
                  ? "text-light-on-surface-variant"
                  : "text-light-primary font-semibold"
              }
            >
              2. Payment
            </span>
            <span className="material-symbols-outlined text-[16px] text-light-outline">
              chevron_right
            </span>
            <span
              id="step-confirm-label"
              className={
                isConfirmed
                  ? "text-light-secondary font-semibold"
                  : "text-light-on-surface-variant"
              }
            >
              3. Confirmation
            </span>
          </nav>

          <Link
            href="/askme"
            className="h-10 px-4 rounded-full bg-light-tertiary/10 text-light-tertiary border border-light-tertiary/20 flex items-center gap-1.5 font-label text-label-md whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
            <span>Ask Me</span>
          </Link>
        </div>
      </header>

      <main className="max-w-[1280px] mx-auto px-8 py-8">
        {/* Checkout Two-Column Flow */}
        {!isConfirmed ? (
          <div id="checkout-view" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Trip Details, Guest KYC, Payment */}
            <div className="lg:col-span-7 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-headline text-headline-lg text-light-on-surface">
                  Confirm &amp; pay
                </h1>
                <div
                  className="p-1 rounded-full bg-light-surface-container border border-light-outline-variant/60 flex items-center gap-1"
                  role="tablist"
                  aria-label="Booking type"
                >
                  <button
                    type="button"
                    id="mode-stay-btn"
                    role="tab"
                    aria-selected={bookingMode === "stay"}
                    onClick={() => setBookingMode("stay")}
                    className={`h-9 px-4 rounded-full font-label text-label-md flex items-center gap-1.5 transition-all duration-state-change whitespace-nowrap cursor-pointer ${
                      bookingMode === "stay"
                        ? "bg-light-primary text-light-on-primary"
                        : "text-light-on-surface-variant"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">bed</span>
                    <span>Stay reservation</span>
                  </button>
                  <button
                    type="button"
                    id="mode-ride-btn"
                    role="tab"
                    aria-selected={bookingMode === "ride"}
                    onClick={() => setBookingMode("ride")}
                    className={`h-9 px-4 rounded-full font-label text-label-md flex items-center gap-1.5 transition-all duration-state-change whitespace-nowrap cursor-pointer ${
                      bookingMode === "ride"
                        ? "bg-light-secondary text-light-on-secondary"
                        : "text-light-on-surface-variant"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">two_wheeler</span>
                    <span>Scooty rental</span>
                  </button>
                </div>
              </div>

              {/* Trip / Rental Schedule */}
              <section className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/70 p-6 space-y-4">
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  Your schedule
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded bg-light-surface-container-low border border-light-outline-variant/50">
                    <div className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                      Dates
                    </div>
                    <div
                      id="schedule-dates"
                      className="font-headline text-title-md text-light-on-surface mt-1"
                    >
                      {d.dates}
                    </div>
                  </div>
                  <div className="p-3.5 rounded bg-light-surface-container-low border border-light-outline-variant/50">
                    <div
                      id="schedule-extra-label"
                      className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant"
                    >
                      {d.extraLabel}
                    </div>
                    <div
                      id="schedule-extra"
                      className="font-headline text-title-md text-light-on-surface mt-1"
                    >
                      {d.extra}
                    </div>
                  </div>
                </div>
              </section>

              {/* Guest Details & DigiLocker */}
              <section className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/70 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-headline text-headline-sm text-light-on-surface">
                    Guest &amp; KYC details
                  </h2>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-secondary-container/60 text-light-on-secondary-container font-label text-label-sm">
                    <span className="material-symbols-outlined text-[15px]">verified</span>
                    <span>DigiLocker verified</span>
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      Full name
                    </span>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full h-11 px-3.5 rounded bg-light-surface-container-low border border-light-outline-variant/70 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-0"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      WhatsApp / Phone
                    </span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full h-11 px-3.5 rounded bg-light-surface-container-low border border-light-outline-variant/70 font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-0"
                    />
                  </label>
                </div>
              </section>

              {/* Payment Method */}
              <section className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/70 p-6 space-y-4">
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  Choose how to pay
                </h2>
                <div className="space-y-3" id="payment-options">
                  <label
                    className={`block rounded border p-4 cursor-pointer transition-colors ${
                      payMethod === "upi"
                        ? "border-light-primary bg-light-surface-variant/20"
                        : "border-light-outline-variant/70 bg-light-surface-container-lowest"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="pay_method"
                          value="upi"
                          checked={payMethod === "upi"}
                          onChange={() => setPayMethod("upi")}
                          className="accent-light-primary text-light-primary focus:ring-light-primary"
                        />
                        <span className="font-label text-label-lg text-light-on-surface">
                          UPI (GPay, PhonePe, BHIM)
                        </span>
                      </div>
                      <span className="font-label text-label-sm text-light-secondary">
                        Instant confirmation
                      </span>
                    </div>
                    {payMethod === "upi" && (
                      <div
                        id="upi-details"
                        className="mt-3 pt-3 border-t border-light-outline-variant/50 flex flex-wrap items-center gap-3"
                      >
                        <button
                          type="button"
                          onClick={() => setUpiId("aarav@okicici")}
                          className="h-9 px-3.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant font-label text-label-md text-light-on-surface cursor-pointer hover:bg-light-surface-container-low"
                        >
                          GPay
                        </button>
                        <button
                          type="button"
                          onClick={() => setUpiId("9820451290@ybl")}
                          className="h-9 px-3.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant font-label text-label-md text-light-on-surface cursor-pointer hover:bg-light-surface-container-low"
                        >
                          PhonePe
                        </button>
                        <input
                          id="upi-input"
                          type="text"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          className="flex-1 min-w-[180px] h-9 px-3 rounded bg-light-surface-container-lowest border border-light-outline-variant/80 font-mono text-mono-sm text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-0"
                        />
                      </div>
                    )}
                  </label>

                  <label
                    className={`block rounded border p-4 cursor-pointer transition-colors ${
                      payMethod === "card"
                        ? "border-light-primary bg-light-surface-variant/20"
                        : "border-light-outline-variant/70 bg-light-surface-container-lowest"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="pay_method"
                          value="card"
                          checked={payMethod === "card"}
                          onChange={() => setPayMethod("card")}
                          className="accent-light-primary text-light-primary focus:ring-light-primary"
                        />
                        <span className="font-label text-label-lg text-light-on-surface">
                          Credit or debit card
                        </span>
                      </div>
                      <span className="material-symbols-outlined text-[20px] text-light-on-surface-variant">
                        credit_card
                      </span>
                    </div>
                    {payMethod === "card" && (
                      <div
                        id="card-details"
                        className="mt-3 pt-3 border-t border-light-outline-variant/50 grid grid-cols-4 gap-3"
                      >
                        <input
                          type="text"
                          value={cardNumber}
                          onChange={(e) => setCardNumber(e.target.value)}
                          aria-label="Card number"
                          className="col-span-2 h-10 px-3 rounded bg-light-surface-container-low border border-light-outline-variant/70 font-mono text-mono-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                        />
                        <input
                          type="text"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          aria-label="Card expiry"
                          className="h-10 px-3 rounded bg-light-surface-container-low border border-light-outline-variant/70 font-mono text-mono-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                        />
                        <input
                          type="password"
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value)}
                          aria-label="Card CVV"
                          className="h-10 px-3 rounded bg-light-surface-container-low border border-light-outline-variant/70 font-mono text-mono-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                        />
                      </div>
                    )}
                  </label>

                  <label
                    className={`block rounded border p-4 cursor-pointer transition-colors ${
                      payMethod === "arrival"
                        ? "border-light-primary bg-light-surface-variant/20"
                        : "border-light-outline-variant/70 bg-light-surface-container-lowest"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="pay_method"
                          value="arrival"
                          checked={payMethod === "arrival"}
                          onChange={() => setPayMethod("arrival")}
                          className="accent-light-primary text-light-primary focus:ring-light-primary"
                        />
                        <span
                          id="arrival-label"
                          className="font-label text-label-lg text-light-on-surface"
                        >
                          {d.arrivalLabel}
                        </span>
                      </div>
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        Pay on arrival
                      </span>
                    </div>
                  </label>
                </div>
              </section>
            </div>

            {/* Right Column: Sticky Summary & Pay CTA */}
            <aside className="lg:col-span-5 sticky top-24 bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/80 p-6 space-y-5">
              <div className="flex gap-4">
                <img
                  id="summary-img"
                  src={d.img}
                  alt={d.title}
                  className="w-24 h-24 rounded object-cover shrink-0 bg-light-surface-container"
                />
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      id="summary-badge"
                      className="px-2.5 py-0.5 rounded-full bg-light-surface-variant text-light-on-surface-variant font-label text-label-sm"
                    >
                      {d.badge}
                    </span>
                    <span className="inline-flex items-center gap-0.5 font-mono text-mono-sm text-light-on-surface">
                      <span
                        className="material-symbols-outlined text-[14px] text-light-primary"
                        style={{ fontVariationSettings: "'FILL' 1, 'wght' 500" }}
                      >
                        star
                      </span>
                      <span id="summary-rating">{d.rating}</span>
                    </span>
                  </div>
                  <h2
                    id="summary-title"
                    className="font-headline text-headline-sm text-light-on-surface truncate"
                  >
                    {d.title}
                  </h2>
                  <p id="summary-subtitle" className="text-body-md text-light-on-surface-variant">
                    {d.subtitle}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-light-outline-variant/60 space-y-2.5">
                <h3 className="font-headline text-title-md text-light-on-surface">Price details</h3>
                <div className="space-y-2 text-body-md">
                  <div className="flex items-center justify-between">
                    <span id="line1-label" className="text-light-on-surface-variant">
                      {d.line1Label}
                    </span>
                    <span id="line1-val" className="font-mono text-mono-md text-light-on-surface">
                      {d.line1Val}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span id="line2-label" className="text-light-on-surface-variant">
                      {d.line2Label}
                    </span>
                    <span id="line2-val" className="font-mono text-mono-md text-light-on-surface">
                      {d.line2Val}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span id="line3-label" className="text-light-on-surface-variant">
                      {d.line3Label}
                    </span>
                    <span id="line3-val" className="font-mono text-mono-md text-light-on-surface">
                      {d.line3Val}
                    </span>
                  </div>
                </div>
                <div className="pt-3 border-t border-light-outline-variant/70 flex items-center justify-between">
                  <span className="font-headline text-title-md text-light-on-surface">
                    Total (INR)
                  </span>
                  <span id="total-val" className="font-headline text-headline-md text-light-on-surface">
                    {d.total}
                  </span>
                </div>
              </div>

              <button
                type="button"
                id="pay-cta"
                disabled={submitting}
                onClick={() => void handleConfirmBooking()}
                className="w-full h-12 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg flex items-center justify-center gap-2 hover:bg-light-primary-container transition-colors duration-state-change cursor-pointer disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[18px]">lock</span>
                <span id="pay-cta-label">
                  {submitting ? "Verifying DigiLocker & Payment..." : `Pay ${d.total}`}
                </span>
              </button>
              {checkoutError && (
                <p className="text-xs font-semibold text-light-error">{checkoutError}</p>
              )}
              {digiLockerMasked && (
                <p className="text-xs font-semibold text-light-secondary">
                  DigiLocker Verified: {digiLockerMasked}
                </p>
              )}

              <p id="policy-note" className="text-body-sm text-light-on-surface-variant">
                {d.policy}
              </p>
            </aside>
          </div>
        ) : (
          /* Confirmed View */
          <div id="confirmed-view" className="max-w-[760px] mx-auto space-y-6 py-4">
            <section className="bg-light-secondary-container/45 border border-light-secondary/30 rounded-lg p-6 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-sm">
                  <span
                    className="material-symbols-outlined text-[15px]"
                    style={{ fontVariationSettings: "'FILL' 1, 'wght' 500" }}
                  >
                    check_circle
                  </span>
                  <span>Confirmed</span>
                </span>
                <span className="font-mono text-mono-md text-light-on-surface">
                  Booking ID: {displayBookingId}
                </span>
              </div>
              <h1 className="font-headline text-headline-lg text-light-on-surface">
                You’re all set, {firstName}
              </h1>
              <p id="confirmed-sub" className="text-body-lg text-light-on-surface-variant">
                {d.confirmedSub}
              </p>
            </section>

            <section className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/80 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="flex items-center gap-5">
                <div className="w-24 h-24 rounded-lg bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[64px] text-light-on-surface">
                    qr_code_2
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="font-label text-label-sm uppercase tracking-wider text-light-secondary">
                    DigiLocker Check-in Pass
                  </span>
                  <h2 id="pass-title" className="font-headline text-headline-md text-light-on-surface">
                    {d.passTitle}
                  </h2>
                  <div id="pass-time" className="text-body-md text-light-on-surface-variant">
                    {d.passTime}
                  </div>
                  <div id="pass-loc" className="text-body-sm text-light-on-surface-variant">
                    {d.passLoc}
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-2.5 shrink-0">
                <Link
                  href="/trips"
                  className="h-11 px-6 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg flex items-center justify-center gap-2 whitespace-nowrap hover:bg-light-primary-container transition-colors"
                >
                  <span>View in Trips</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </Link>
                <Link
                  href="/"
                  className="h-11 px-6 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-label text-label-lg flex items-center justify-center whitespace-nowrap hover:bg-light-surface-container transition-colors"
                >
                  <span>Back to Home</span>
                </Link>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default function CheckoutBookingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-light-surface text-light-on-surface font-body flex items-center justify-center">
          <span className="font-label text-label-lg text-light-on-surface-variant">
            Loading checkout...
          </span>
        </div>
      }
    >
      <CheckoutConfirmationContent />
    </Suspense>
  );
}
