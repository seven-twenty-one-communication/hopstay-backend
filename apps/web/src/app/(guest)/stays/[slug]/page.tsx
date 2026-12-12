"use client";

import { useState } from "react";
import Link from "next/link";

const GUEST_OPTIONS = ["2 adults", "3 adults", "4 adults", "1 adult"];

export default function StayDetailPage() {
  const [wishlisted, setWishlisted] = useState(false);
  const [showAiReply, setShowAiReply] = useState(true);
  const [guestIndex, setGuestIndex] = useState(0);

  return (
    <div
      className="min-h-[1024px] w-full bg-light-surface flex flex-col"
      data-stitch-vh="min-h-[1024px]===min-h-screen"
    >
      {/* Web Header */}
      <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-8 py-4 flex items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              aria-label="Back to discovery"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low"
            >
              <span className="material-symbols-outlined text-[20px]">
                arrow_back
              </span>
            </Link>
            <Link href="/" className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-primary text-light-on-primary">
                <span
                  className="material-symbols-outlined text-[20px]"
                  aria-hidden="true"
                >
                  explore
                </span>
              </span>
              <span
                data-design-text-token="headline-sm"
                className="font-headline text-headline-sm text-light-on-surface"
              >
                Hopstay
              </span>
            </Link>
          </div>

          <nav
            aria-label="Global actions"
            className="flex items-center gap-4 shrink-0"
          >
            <Link
              href="/trips"
              data-design-text-token="label-lg"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface"
            >
              Trips
            </Link>
            <Link
              data-component-id="button-with-icon"
              data-component-type="button"
              data-component-variant="with-icon"
              href="/askme"
              id="web-detail-ai-header"
              className="inline-flex items-center justify-center gap-2 h-10 rounded-full bg-light-tertiary px-4 text-light-on-tertiary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-tertiary-container"
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                auto_awesome
              </span>
              <span data-design-text-token="label-lg">Ask Me</span>
            </Link>
            <button
              data-component-id="button-icon"
              data-component-type="button"
              data-component-variant="icon"
              type="button"
              aria-label="Save to wishlist"
              aria-pressed={wishlisted}
              onClick={() => setWishlisted((prev) => !prev)}
              className={`inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest border border-light-outline-variant hover:bg-light-surface-container-low transition-colors ${
                wishlisted ? "text-light-primary" : "text-light-on-surface"
              }`}
            >
              <span
                className="material-symbols-outlined text-[20px]"
                style={{
                  fontVariationSettings: wishlisted ? "'FILL' 1" : "'FILL' 0",
                }}
              >
                favorite
              </span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl w-full mx-auto px-8 py-8 flex flex-col gap-8">
        {/* Title Bar */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <h1
              data-design-text-token="headline-lg"
              className="font-headline text-headline-lg text-light-on-surface"
            >
              Laterite Garden Villa
            </h1>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <span
                  className="material-symbols-outlined text-[18px] text-light-primary"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  star
                </span>
                <span
                  data-design-text-token="label-lg"
                  className="font-label text-label-lg text-light-on-surface tabular-nums"
                >
                  4.94
                </span>
                <span
                  data-design-text-token="body-md"
                  className="font-body text-body-md text-light-on-surface-variant"
                >
                  (48 reviews)
                </span>
              </div>
              <span
                data-design-text-token="body-md"
                className="font-body text-body-md text-light-on-surface-variant"
              >
                Assagao, North Goa · 2 bedrooms · 4 guests
              </span>
            </div>
          </div>
        </div>

        {/* 2-Column Photo Gallery */}
        <section
          aria-label="Property gallery"
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <div className="aspect-[4/3] w-full rounded-lg overflow-hidden bg-light-surface-container border border-light-outline-variant">
            <img
              src="https://lh3.googleusercontent.com/aida/ALJJyrAV4ZBvwzsgupampeElnACHXP3mtGkdaWEYGv0y-EKLB26QnJb6p-kN3AqiYDUVOzoTnmQeJ8FECgZYXAxJ3upURynhFbB54ti5zY5QBD1AVISnTr3fEm63vPzBiNrdPmcnTJYyAIcG3zsuTizC6fSQR-TRqHcqEYlLP9IZflzQ8CWyMvQ5zV1A50B1mWcPmgAOVAeeXq-kkHQck8sqGRqnKqCVmVi1PLB-UwtVWhVtlHmUDaF4kNaG"
              alt="Sunlit laterite stone villa exterior with plunge pool"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="aspect-[4/3] w-full rounded-lg overflow-hidden bg-light-surface-container border border-light-outline-variant">
            <img
              src="https://lh3.googleusercontent.com/aida/ALJJyrBRQay6zORY9mz-kMLvAz4vOMTR9bGD7zGBfWjU1I7QDl1hILduGwgTK6Cxy7Wo_EIAiiucbryh0tPwpm63u-7TG842JUtNRwsE_Of_Q-gQaCI-SRbXZxf6Tsu2LWp_RTK6VIX5FyLwECcFH-Fh8oVNIe-Guma-R_mUxzzac7wBpf5i2RX4ixzLmcrYWqaY8gRh-HCrK8OxXP6Yx2zUwC4onaz1gLwqKKwmVUcZvB4c_iVJ3eWitHV0YRPF"
              alt="Boutique Goan villa bedroom with teak four-poster bed"
              className="w-full h-full object-cover"
            />
          </div>
        </section>

        {/* Two-Column Detail + Sticky Booking Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column */}
          <div className="lg:col-span-7 flex flex-col gap-8">
            {/* Host */}
            <section className="flex items-center justify-between gap-4 pb-6 border-b border-light-outline-variant">
              <div className="flex items-center gap-3.5">
                <img
                  src="https://lh3.googleusercontent.com/aida/ALJJyrClhg9VPfsQcf7e2aPMSDUWLkE0Hy3HdpdpAihTINimZ1m9gH96dmzQQDd1ZGkvk_2l5WOZpbfYnsiFWgZ59tqDwm_R04C9jVKr-xc4qRlB222JhI_LkNTDgHyf758TI8DRiF_0ARZN4-N8dwMs79D6N86YvwHiQJEVfzVU3bVHlx5k_oVj7AdDnyvSToHjbwDpr3S_qTgN-VmdjZopwKNpzC08FzAZn7hlHCNCW54gdZrXFB3q9WOVvzY3QQ"
                  alt="Host Ananya"
                  className="w-12 h-12 rounded-full object-cover shrink-0"
                />
                <div className="flex flex-col">
                  <h2
                    data-design-text-token="headline-sm"
                    className="font-headline text-headline-sm text-light-on-surface"
                  >
                    Hosted by Ananya
                  </h2>
                  <p
                    data-design-text-token="body-md"
                    className="font-body text-body-md text-light-on-surface-variant"
                  >
                    Superhost · 4 years hosting · Local route tips included
                  </p>
                </div>
              </div>
            </section>

            {/* Description & Amenities */}
            <section className="flex flex-col gap-4 pb-6 border-b border-light-outline-variant">
              <h2
                data-design-text-token="headline-sm"
                className="font-headline text-headline-sm text-light-on-surface"
              >
                About this stay
              </h2>
              <p
                data-design-text-token="body-lg"
                className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose"
              >
                Tucked behind flowering bougainvillea in quiet Assagao, this
                restored laterite-stone villa pairs shaded verandas and a
                private plunge pool with fast fiber Wi-Fi and gated scooty
                parking.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="flex items-center gap-2.5 rounded bg-light-surface-container-lowest border border-light-outline-variant p-3.5">
                  <span
                    className="material-symbols-outlined text-[20px] text-light-primary"
                    aria-hidden="true"
                  >
                    pool
                  </span>
                  <span
                    data-design-text-token="body-md"
                    className="font-body text-body-md text-light-on-surface"
                  >
                    Private plunge pool
                  </span>
                </div>
                <div className="flex items-center gap-2.5 rounded bg-light-surface-container-lowest border border-light-outline-variant p-3.5">
                  <span
                    className="material-symbols-outlined text-[20px] text-light-primary"
                    aria-hidden="true"
                  >
                    wifi
                  </span>
                  <span
                    data-design-text-token="body-md"
                    className="font-body text-body-md text-light-on-surface"
                  >
                    150 Mbps fiber Wi-Fi
                  </span>
                </div>
                <div className="flex items-center gap-2.5 rounded bg-light-surface-container-lowest border border-light-outline-variant p-3.5">
                  <span
                    className="material-symbols-outlined text-[20px] text-light-primary"
                    aria-hidden="true"
                  >
                    kitchen
                  </span>
                  <span
                    data-design-text-token="body-md"
                    className="font-body text-body-md text-light-on-surface"
                  >
                    Full Goan kitchen
                  </span>
                </div>
                <div className="flex items-center gap-2.5 rounded bg-light-surface-container-lowest border border-light-outline-variant p-3.5">
                  <span
                    className="material-symbols-outlined text-[20px] text-light-primary"
                    aria-hidden="true"
                  >
                    local_parking
                  </span>
                  <span
                    data-design-text-token="body-md"
                    className="font-body text-body-md text-light-on-surface"
                  >
                    Shaded scooty parking
                  </span>
                </div>
              </div>
            </section>

            {/* Separate Nearby Scooty & Car Rentals */}
            <section className="flex flex-col gap-4 pb-6 border-b border-light-outline-variant">
              <div className="flex items-baseline justify-between gap-2">
                <h2
                  data-design-text-token="headline-sm"
                  className="font-headline text-headline-sm text-light-on-surface"
                >
                  Scooties &amp; cars nearby
                </h2>
                <span
                  data-design-text-token="body-md"
                  className="font-body text-body-md text-light-on-surface-variant"
                >
                  Optional · Book separately
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <article
                  data-component-id="card-action"
                  data-component-type="card"
                  data-component-variant="action"
                  className="flex flex-col justify-between rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-col gap-1">
                      <span
                        data-design-text-token="label-md"
                        className="inline-flex w-fit items-center rounded-full bg-light-secondary-container px-2.5 py-0.5 font-label text-label-md text-light-on-secondary-container"
                      >
                        250m away
                      </span>
                      <h3
                        data-design-text-token="title-md"
                        className="font-title text-title-md text-light-on-surface mt-1"
                      >
                        Honda Activa 6G
                      </h3>
                      <p
                        data-design-text-token="body-sm"
                        className="font-body text-body-sm text-light-on-surface-variant"
                      >
                        2 helmets · Automatic
                      </p>
                    </div>
                    <img
                      src="https://lh3.googleusercontent.com/aida/ALJJyrCHlTlao7U3oLOhnm3xJm6XJ-CWCahOnnsi6qbmv2Bu6MVVcXo0vh6DJW-R_SJ7oVjUB2zUqGVJkEkQtZfKzXFnuadWGGXIhqjpCxQf6NCo-mqsk7QXAINjtUz1y_WbrVHTkChBY4SigfxVDr2k4m4Qlxe4cwab_xP5FAREqPxdF1O1S0bz4Q6FM0pB2WugwAXI2BaeqoVuCRJNFPF7RyVwIWsOfry61fu0_J5wRg_PoaobL4mV5Q33_HYC-Pgk"
                      alt="White scooter parked near villa"
                      className="w-20 h-16 rounded object-cover shrink-0"
                    />
                  </div>
                  <footer className="flex items-center justify-between pt-3 border-t border-light-outline-variant">
                    <p
                      data-design-text-token="mono-md"
                      className="font-mono text-mono-md text-light-on-surface tabular-nums"
                    >
                      ₹499{" "}
                      <span
                        data-design-text-token="body-sm"
                        className="font-body text-body-sm text-light-on-surface-variant"
                      >
                        / day
                      </span>
                    </p>
                    <Link
                      href="/rides"
                      className="inline-flex items-center justify-center rounded-full bg-light-secondary px-4 py-2 text-light-on-secondary font-label text-label-md hover:opacity-90"
                    >
                      <span data-design-text-token="label-md">Book scooty</span>
                    </Link>
                  </footer>
                </article>

                <article
                  data-component-id="card-action"
                  data-component-type="card"
                  data-component-variant="action"
                  className="flex flex-col justify-between rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-col gap-1">
                      <span
                        data-design-text-token="label-md"
                        className="inline-flex w-fit items-center rounded-full bg-light-secondary-container px-2.5 py-0.5 font-label text-label-md text-light-on-secondary-container"
                      >
                        600m away
                      </span>
                      <h3
                        data-design-text-token="title-md"
                        className="font-title text-title-md text-light-on-surface mt-1"
                      >
                        Compact Hill SUV
                      </h3>
                      <p
                        data-design-text-token="body-sm"
                        className="font-body text-body-sm text-light-on-surface-variant"
                      >
                        5 seats · Unlimited km
                      </p>
                    </div>
                    <img
                      src="https://lh3.googleusercontent.com/aida/ALJJyrCS99gkNOhIXXQg1OUEFgJ5ESVeZRaR-3i2FXuZKx9QGlHtx7JSarmNorI1ovlaOrljWE4EAm7EgHfWs8B71ZeI8PqjKN7dlzvEjnwIh_uxeraYpF0a2vuaKZW1grMl6NtgZ3C9C9gb1TUjsUyz-jLVEnuD0KPmQTw1afWH1yzWAsk4LOE1YpULci-SFCZYlTyJWJ9QMPSOgOtdDQpvXg_l_WOxkE9jQQZofxexLOlKLm8I7N2IFmSw6g"
                      alt="Compact silver SUV"
                      className="w-20 h-16 rounded object-cover shrink-0"
                    />
                  </div>
                  <footer className="flex items-center justify-between pt-3 border-t border-light-outline-variant">
                    <p
                      data-design-text-token="mono-md"
                      className="font-mono text-mono-md text-light-on-surface tabular-nums"
                    >
                      ₹1,850{" "}
                      <span
                        data-design-text-token="body-sm"
                        className="font-body text-body-sm text-light-on-surface-variant"
                      >
                        / day
                      </span>
                    </p>
                    <Link
                      href="/rides"
                      className="inline-flex items-center justify-center rounded-full bg-light-secondary px-4 py-2 text-light-on-secondary font-label text-label-md hover:opacity-90"
                    >
                      <span data-design-text-token="label-md">Book car</span>
                    </Link>
                  </footer>
                </article>
              </div>
            </section>

            {/* Ask Hopstay AI Area Guide */}
            <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="material-symbols-outlined text-[20px] text-light-tertiary"
                    aria-hidden="true"
                  >
                    auto_awesome
                  </span>
                  <h2
                    data-design-text-token="title-md"
                    className="font-title text-title-md text-light-on-surface"
                  >
                    Ask Hopstay AI about Assagao
                  </h2>
                </div>
                <button
                  type="button"
                  id="web-detail-ai-btn"
                  aria-expanded={showAiReply}
                  onClick={() => setShowAiReply((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-light-tertiary px-4 py-2 text-light-on-tertiary font-label text-label-md hover:bg-light-tertiary-container"
                >
                  <span data-design-text-token="label-md">Ask local tips</span>
                </button>
              </div>
              {showAiReply && (
                <div
                  id="web-detail-ai-reply"
                  className="rounded bg-light-surface-container-low p-3.5 border border-light-outline-variant"
                >
                  <p
                    data-design-text-token="body-md"
                    className="font-body text-body-md text-light-on-surface"
                  >
                    Vagator Beach is 8 mins by scooty (3.2 km). Artjuna &amp;
                    Babka cafes are 4 mins down the lane, with shaded
                    two-wheeler parking right outside.
                  </p>
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Sticky Stay Checkout Card */}
          <aside className="lg:col-span-5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-5 sticky top-24">
            <div className="flex items-baseline justify-between gap-2">
              <p
                data-design-text-token="headline-md"
                className="font-headline text-headline-md text-light-on-surface tabular-nums"
              >
                ₹4,200{" "}
                <span
                  data-design-text-token="body-md"
                  className="font-body text-body-md text-light-on-surface-variant"
                >
                  / night
                </span>
              </p>
              <span
                data-design-text-token="label-md"
                className="font-label text-label-md text-light-secondary"
              >
                Free cancellation 48h
              </span>
            </div>

            <div className="grid grid-cols-2 rounded bg-light-surface-container-low border border-light-outline-variant overflow-hidden">
              <div className="p-3 border-r border-b border-light-outline-variant">
                <span
                  data-design-text-token="label-md"
                  className="block font-label text-label-md text-light-on-surface-variant"
                >
                  Check-in
                </span>
                <span
                  data-design-text-token="body-md"
                  className="font-body text-body-md text-light-on-surface tabular-nums"
                >
                  12 Dec 2026
                </span>
              </div>
              <div className="p-3 border-b border-light-outline-variant">
                <span
                  data-design-text-token="label-md"
                  className="block font-label text-label-md text-light-on-surface-variant"
                >
                  Check-out
                </span>
                <span
                  data-design-text-token="body-md"
                  className="font-body text-body-md text-light-on-surface tabular-nums"
                >
                  14 Dec 2026
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setGuestIndex((prev) => (prev + 1) % GUEST_OPTIONS.length)
                }
                className="col-span-2 p-3 text-left hover:bg-light-surface-container transition-colors"
              >
                <span
                  data-design-text-token="label-md"
                  className="block font-label text-label-md text-light-on-surface-variant"
                >
                  Guests
                </span>
                <span
                  data-design-text-token="body-md"
                  className="font-body text-body-md text-light-on-surface"
                >
                  {GUEST_OPTIONS[guestIndex]}
                </span>
              </button>
            </div>

            <Link
              href="/checkout/demo-booking"
              data-component-id="button-primary"
              data-component-type="button"
              data-component-variant="primary"
              className="w-full inline-flex items-center justify-center rounded-full bg-light-primary px-6 py-3.5 text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container"
            >
              <span data-design-text-token="label-lg">Reserve stay</span>
            </Link>

            <div className="flex flex-col gap-2 pt-3 border-t border-light-outline-variant">
              <div className="flex items-center justify-between">
                <span
                  data-design-text-token="body-md"
                  className="font-body text-body-md text-light-on-surface-variant"
                >
                  ₹4,200 × 2 nights
                </span>
                <span
                  data-design-text-token="mono-md"
                  className="font-mono text-mono-md text-light-on-surface tabular-nums"
                >
                  ₹8,400
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span
                  data-design-text-token="body-md"
                  className="font-body text-body-md text-light-on-surface-variant"
                >
                  Cleaning &amp; service fee
                </span>
                <span
                  data-design-text-token="mono-md"
                  className="font-mono text-mono-md text-light-on-surface tabular-nums"
                >
                  ₹650
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant">
                <span
                  data-design-text-token="title-md"
                  className="font-title text-title-md text-light-on-surface"
                >
                  Total stay
                </span>
                <span
                  data-design-text-token="mono-md"
                  className="font-mono text-mono-md text-light-on-surface tabular-nums"
                >
                  ₹9,050
                </span>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-light-outline-variant bg-light-surface-container-low">
        <div className="max-w-7xl mx-auto px-8 py-6 flex flex-wrap items-center justify-between gap-4">
          <p
            data-design-text-token="body-sm"
            className="font-body text-body-sm text-light-on-surface-variant"
          >
            Hopstay · Stays, nearby scooties &amp; cars, and AI trip planning
          </p>
          <div className="flex items-center gap-6">
            <Link
              href="/"
              data-design-text-token="body-sm"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Stays
            </Link>
            <Link
              href="/rides"
              data-design-text-token="body-sm"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Scooty &amp; Car Rentals
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
