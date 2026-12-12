"use client";

import { useState } from "react";
import Link from "next/link";

const DINING_CATEGORIES = [
  "Best breakfast",
  "Popular brunch",
  "Lunch",
  "Dinner",
  "Local cuisine",
  "Street food",
  "Family",
  "Romantic",
  "Budget",
  "Premium",
] as const;

export default function ExploreGoaPage() {
  const [activeDiningCategory, setActiveDiningCategory] =
    useState<string>("Best breakfast");
  const [savedDestination, setSavedDestination] = useState(false);
  const [addedToTrip, setAddedToTrip] = useState(false);
  const [sharedFeedback, setSharedFeedback] = useState(false);

  function handleShare() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    setSharedFeedback(true);
    setTimeout(() => setSharedFeedback(false), 2000);
  }

  return (
    <div
      className="min-h-[1024px] w-full bg-light-surface flex flex-col"
      data-stitch-vh="min-h-[1024px]===min-h-screen"
    >
      {/* Web Header */}
      <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-8 py-4 flex items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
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

          {/* Section Jump Links */}
          <nav
            aria-label="Destination sections"
            className="hidden md:flex items-center gap-6"
          >
            <a
              href="#attractions"
              data-design-text-token="label-lg"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface"
            >
              Attractions
            </a>
            <a
              href="#dining"
              data-design-text-token="label-lg"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface"
            >
              Dining
            </a>
            <a
              href="#itineraries"
              data-design-text-token="label-lg"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface"
            >
              Itineraries
            </a>
            <a
              href="#stays-rides"
              data-design-text-token="label-lg"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface"
            >
              Stays &amp; Rides
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/askme"
              data-component-id="button-with-icon"
              data-component-type="button"
              data-component-variant="with-icon"
              className="inline-flex items-center justify-center gap-2 h-10 rounded-full bg-light-tertiary px-4 text-light-on-tertiary font-label text-label-lg hover:bg-light-tertiary-container"
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                auto_awesome
              </span>
              <span data-design-text-token="label-lg">Ask Me</span>
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center justify-center h-10 rounded-full bg-light-surface-container-lowest border border-light-outline-variant px-4 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container-low"
            >
              <span data-design-text-token="label-lg">Sign in</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-8 py-8 flex flex-col gap-12">
        {/* Destination Hero */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 flex flex-col gap-4">
            <span
              data-design-text-token="label-md"
              className="inline-flex w-fit items-center rounded-full bg-light-surface-container-low border border-light-outline-variant px-3 py-1 font-label text-label-md text-light-primary"
            >
              Destination Guide · India
            </span>
            <h1
              data-design-text-token="display-lg"
              className="font-display text-display-lg text-light-on-surface text-balance"
            >
              Explore Goa
            </h1>
            <p
              data-design-text-token="body-lg"
              className="font-body text-body-lg text-light-on-surface-variant text-pretty"
            >
              Sunlit laterite villages, Portuguese-era hill forts, hidden jungle
              waterfalls, and coastal cafés—curated by Hopstay editors with
              nearby stays and scooties ready.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                aria-pressed={savedDestination}
                onClick={() => setSavedDestination((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-full bg-light-primary px-5 py-2.5 text-light-on-primary font-label text-label-lg hover:bg-light-primary-container"
              >
                <span
                  className="material-symbols-outlined text-[18px]"
                  style={{
                    fontVariationSettings: savedDestination
                      ? "'FILL' 1"
                      : "'FILL' 0",
                  }}
                  aria-hidden="true"
                >
                  bookmark
                </span>
                <span data-design-text-token="label-lg">
                  {savedDestination ? "Saved" : "Save destination"}
                </span>
              </button>
              <button
                type="button"
                aria-pressed={addedToTrip}
                onClick={() => setAddedToTrip((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-full bg-light-surface-container-lowest border border-light-outline-variant px-5 py-2.5 text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low"
              >
                <span
                  className="material-symbols-outlined text-[18px]"
                  aria-hidden="true"
                >
                  {addedToTrip ? "check_circle" : "add_circle"}
                </span>
                <span data-design-text-token="label-lg">
                  {addedToTrip ? "Added to trip" : "Add to trip"}
                </span>
              </button>
              <button
                type="button"
                aria-label="Share destination guide"
                onClick={handleShare}
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low"
              >
                <span className="material-symbols-outlined text-[18px]">
                  {sharedFeedback ? "check" : "share"}
                </span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-3">
                <span
                  data-design-text-token="label-md"
                  className="block font-label text-label-md text-light-on-surface-variant"
                >
                  Best time to visit
                </span>
                <span
                  data-design-text-token="body-md"
                  className="font-body text-body-md text-light-on-surface"
                >
                  Nov – Feb (24°C–31°C)
                </span>
              </div>
              <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-3">
                <span
                  data-design-text-token="label-md"
                  className="block font-label text-label-md text-light-on-surface-variant"
                >
                  Getting around
                </span>
                <span
                  data-design-text-token="body-md"
                  className="font-body text-body-md text-light-on-surface"
                >
                  Scooty (₹499/day) &amp; SUVs
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 aspect-[16/9] w-full rounded-lg overflow-hidden bg-light-surface-container border border-light-outline-variant">
            <img
              src="https://lh3.googleusercontent.com/aida/ALJJyrBLLGFVw0d5mcoOTPJFeM0mPWqEvTGc6AxFPhLUCYcmuUwcY4Z1uQxw_2BkN5BqHjXramXpiRjmpSJMy3YBz-4oNMCwkUgk8o-DEF2w6aN0fPGfnioZgxg03vKq5VJ6iSoVBQanbhcyzh3y2VWf2UOov4FCXq6h6LY269L18AxHsty8tkBaHQwwHpTG3a83QJDYVLQ-Xd1nhxUWthnLKMKiGW3XQqAstBveMxxC5c2aDzB1XVKntQ8aM2w"
              alt="Golden hour cliffside view of Chapora Fort and Vagator beach in Goa"
              className="w-full h-full object-cover"
            />
          </div>
        </section>

        {/* Attractions, Viewpoints, Forts, Falls, Hidden Gems & Experiences */}
        <section id="attractions" className="flex flex-col gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2
              data-design-text-token="headline-md"
              className="font-headline text-headline-md text-light-on-surface"
            >
              Must-visit places &amp; hidden gems
            </h2>
            <span
              data-design-text-token="body-md"
              className="font-body text-body-md text-light-on-surface-variant"
            >
              Beaches · Forts · Waterfalls · Family · Couples · Adventure ·
              Markets
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            <article className="h-full flex flex-col rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden">
              <div className="relative aspect-[4/3] w-full bg-light-surface-container">
                <img
                  src="https://lh3.googleusercontent.com/aida/ALJJyrBUO0WUs-I5lHS7h7worWhpB92DBKbaoKlas1vSdY92O_XJTnqPj2zWuk1bf4dcWSEbG1XwIAckdLTFjnI6ZTYSkF3sQ8BCKQO9JVVDJN9G2Emonf5bHzJ4NvDnwO2TSqZ6Dtcda6Yvc4IigZwbcxkqGVujMqHPTUzdzp3f9Q__1XKVXYLKO2EoqLf7jxpdolR30g1FFRSUHbqud3LR5P0zNu697KDnorDpeJQ2VeEfrbkqjTcFMu0PBAglNJo5"
                  alt="Dudhsagar Falls in Western Ghats Goa"
                  className="w-full h-full object-cover"
                />
                <span
                  data-design-text-token="label-md"
                  className="absolute top-3 left-3 rounded-full bg-light-surface-container-lowest/95 px-3 py-1 font-label text-label-md text-light-on-surface border border-light-outline-variant"
                >
                  Waterfall · Family
                </span>
              </div>
              <div className="p-4 flex flex-col justify-between flex-1 gap-3">
                <div>
                  <h3
                    data-design-text-token="title-md"
                    className="font-title text-title-md text-light-on-surface"
                  >
                    Dudhsagar Falls
                  </h3>
                  <p
                    data-design-text-token="body-sm"
                    className="font-body text-body-sm text-light-on-surface-variant mt-1"
                  >
                    Four-tiered jungle cascade inside Bhagwan Mahaveer
                    Sanctuary. Best visited early morning.
                  </p>
                </div>
                <a
                  href="https://maps.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  data-design-text-token="label-md"
                  className="inline-flex items-center gap-1 font-label text-label-md text-light-primary"
                >
                  Open directions
                  <span
                    className="material-symbols-outlined text-[15px]"
                    aria-hidden="true"
                  >
                    open_in_new
                  </span>
                </a>
              </div>
            </article>

            <article className="h-full flex flex-col rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 justify-between gap-4">
              <div className="flex flex-col gap-2">
                <span
                  data-design-text-token="label-md"
                  className="inline-flex w-fit rounded-full bg-light-secondary-container px-3 py-0.5 font-label text-label-md text-light-on-secondary-container"
                >
                  Hidden gem · Couples
                </span>
                <h3
                  data-design-text-token="headline-sm"
                  className="font-headline text-headline-sm text-light-on-surface"
                >
                  Kakolem (Tiger) Beach
                </h3>
                <p
                  data-design-text-token="body-md"
                  className="font-body text-body-md text-light-on-surface-variant"
                >
                  Quiet cliffside cove in South Goa reached via a short forest
                  trail—zero beach shacks, crystal water.
                </p>
              </div>
              <a
                href="https://maps.google.com"
                target="_blank"
                rel="noopener noreferrer"
                data-design-text-token="label-md"
                className="inline-flex items-center gap-1 font-label text-label-md text-light-primary"
              >
                Open directions
                <span
                  className="material-symbols-outlined text-[15px]"
                  aria-hidden="true"
                >
                  open_in_new
                </span>
              </a>
            </article>

            <article className="h-full flex flex-col rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 justify-between gap-4">
              <div className="flex flex-col gap-2">
                <span
                  data-design-text-token="label-md"
                  className="inline-flex w-fit rounded-full bg-light-surface-container-low border border-light-outline-variant px-3 py-0.5 font-label text-label-md text-light-primary"
                >
                  Markets · Nightlife · Adventure
                </span>
                <h3
                  data-design-text-token="headline-sm"
                  className="font-headline text-headline-sm text-light-on-surface"
                >
                  Anjuna &amp; Chapora Trail
                </h3>
                <p
                  data-design-text-token="body-md"
                  className="font-body text-body-md text-light-on-surface-variant"
                >
                  Wednesday flea market for artisan crafts, sunset fort
                  viewpoint, and acoustic live music along Ozran cliffs.
                </p>
              </div>
              <a
                href="https://maps.google.com"
                target="_blank"
                rel="noopener noreferrer"
                data-design-text-token="label-md"
                className="inline-flex items-center gap-1 font-label text-label-md text-light-primary"
              >
                Open directions
                <span
                  className="material-symbols-outlined text-[15px]"
                  aria-hidden="true"
                >
                  open_in_new
                </span>
              </a>
            </article>
          </div>
        </section>

        {/* Dining Discovery (10 Categories + Editorial vs Verified Separation) */}
        <section id="dining" className="flex flex-col gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2
              data-design-text-token="headline-md"
              className="font-headline text-headline-md text-light-on-surface"
            >
              Dining discovery &amp; local food
            </h2>
            <span
              data-design-text-token="body-md"
              className="font-body text-body-md text-light-on-surface-variant"
            >
              Editorial picks · Verified hours shown only when checked
            </span>
          </div>

          {/* 10 Dining Categories */}
          <div
            className="flex flex-wrap gap-2"
            role="tablist"
            aria-label="Dining categories"
          >
            {DINING_CATEGORIES.map((category) => {
              const active = activeDiningCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveDiningCategory(category)}
                  className={`web-dine-tab rounded-full px-3.5 py-1.5 font-label text-label-md transition-colors ${
                    active
                      ? "bg-light-primary text-light-on-primary"
                      : "bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            <article className="h-full flex flex-col rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden">
              <div className="relative aspect-[4/3] w-full bg-light-surface-container">
                <img
                  src="https://lh3.googleusercontent.com/aida/ALJJyrANgCjAa47ZmhaB4aB7pHFPWqimIAAxpGK1rAL3jeaYz62lNHehngV-YRnbDmzojUhb2-N7qUurG3qk68qP9bwAcZWMP6_s4iaRtfiMl-JJYqg53hOinDDotPg7aqExYGW5NIHWly8j9pcmFSM7lFlet2OiA8BFCIZos3B71CeENzns97NyWYweWl3kYMdd00bo80m-sw2ePw_8OmEYBPdZmMoBBJDmkhtdkauyxZVSeW7zBTkvalVqOw"
                  alt="Artjuna Garden Cafe in Assagao Goa"
                  className="w-full h-full object-cover"
                />
                <span
                  data-design-text-token="label-md"
                  className="absolute bottom-3 left-3 rounded-full bg-light-surface-container-lowest/95 px-3 py-1 font-label text-label-md text-light-on-surface border border-light-outline-variant"
                >
                  Breakfast &amp; Brunch · Café
                </span>
              </div>
              <div className="p-5 flex flex-col justify-between flex-1 gap-3">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3
                      data-design-text-token="headline-sm"
                      className="font-headline text-headline-sm text-light-on-surface"
                    >
                      Artjuna Garden Café
                    </h3>
                    <span
                      data-design-text-token="mono-sm"
                      className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums"
                    >
                      ₹900 for two
                    </span>
                  </div>
                  <p
                    data-design-text-token="body-md"
                    className="font-body text-body-md text-light-on-surface-variant"
                  >
                    <span className="font-semibold text-light-on-surface">
                      Hopstay Editorial:
                    </span>{" "}
                    Shaded Portuguese courtyard with fresh sourdough, shakshuka,
                    and cold brew.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-light-outline-variant">
                  <span
                    data-design-text-token="body-sm"
                    className="font-body text-body-sm text-light-on-surface-variant"
                  >
                    Anjuna · Verified hours: 8:00 AM–10:00 PM
                  </span>
                  <div className="flex items-center gap-4">
                    <a
                      href="https://maps.google.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      data-design-text-token="label-md"
                      className="font-label text-label-md text-light-primary"
                    >
                      Directions
                    </a>
                    <a
                      href="https://maps.google.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      data-design-text-token="label-md"
                      className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
                    >
                      External reviews
                    </a>
                  </div>
                </div>
              </div>
            </article>

            <article className="h-full flex flex-col rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 justify-between gap-4">
              <div className="flex flex-col gap-2">
                <span
                  data-design-text-token="label-md"
                  className="inline-flex w-fit rounded-full bg-light-surface-container-low border border-light-outline-variant px-3 py-0.5 font-label text-label-md text-light-primary"
                >
                  Local cuisine · Speciality dishes
                </span>
                <h3
                  data-design-text-token="headline-sm"
                  className="font-headline text-headline-sm text-light-on-surface"
                >
                  Vinayak Family Restaurant
                </h3>
                <p
                  data-design-text-token="body-md"
                  className="font-body text-body-md text-light-on-surface-variant"
                >
                  <span className="font-semibold text-light-on-surface">
                    Hopstay Editorial:
                  </span>{" "}
                  Classic Assagao spot for Goan fish thali, prawn rava fry, and
                  local sol kadhi.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-light-outline-variant">
                <span
                  data-design-text-token="body-sm"
                  className="font-body text-body-sm text-light-on-surface-variant"
                >
                  Assagao · Lunch &amp; Dinner
                </span>
                <div className="flex items-center gap-4">
                  <a
                    href="https://maps.google.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    data-design-text-token="label-md"
                    className="font-label text-label-md text-light-primary"
                  >
                    Directions
                  </a>
                  <a
                    href="https://maps.google.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    data-design-text-token="label-md"
                    className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
                  >
                    External reviews
                  </a>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* Suggested Itineraries + Nearby Hopstay Stays & Rentals */}
        <section
          id="itineraries"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
        >
          <div className="lg:col-span-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-2">
              <h2
                data-design-text-token="headline-sm"
                className="font-headline text-headline-sm text-light-on-surface"
              >
                Suggested 3-day Goa itinerary
              </h2>
              <p
                data-design-text-token="body-md"
                className="font-body text-body-md text-light-on-surface-variant"
              >
                <span className="font-semibold text-light-on-surface">
                  Day 1:
                </span>{" "}
                Assagao brunch → Chapora Fort sunset.{" "}
                <span className="font-semibold text-light-on-surface">
                  Day 2:
                </span>{" "}
                Scooty ride to Divar Island &amp; Fontainhas.{" "}
                <span className="font-semibold text-light-on-surface">
                  Day 3:
                </span>{" "}
                Dudhsagar morning trip &amp; Palolem kayak.
              </p>
            </div>
            <p
              data-design-text-token="body-sm"
              className="font-body text-body-sm text-light-on-surface-variant"
            >
              Travel tip: Carry a digital driving license (DigiLocker) for
              scooty pickups and UPI for local markets.
            </p>
          </div>

          <div
            id="stays-rides"
            className="lg:col-span-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col justify-between gap-4"
          >
            <div className="flex flex-col gap-2">
              <h2
                data-design-text-token="headline-sm"
                className="font-headline text-headline-sm text-light-on-surface"
              >
                Stay &amp; ride in Goa
              </h2>
              <p
                data-design-text-token="body-md"
                className="font-body text-body-md text-light-on-surface-variant"
              >
                Book Laterite Garden Villa (₹4,200/night) or reserve a
                standalone Honda Activa 6G (₹499/day) 250m away.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/stays/casa-mariposa-baga"
                className="inline-flex items-center justify-center rounded-full bg-light-primary px-5 py-2.5 text-light-on-primary font-label text-label-lg hover:bg-light-primary-container"
              >
                <span data-design-text-token="label-lg">Explore Goa stays</span>
              </Link>
              <Link
                href="/rides"
                className="inline-flex items-center justify-center rounded-full bg-light-secondary px-5 py-2.5 text-light-on-secondary font-label text-label-lg hover:opacity-90"
              >
                <span data-design-text-token="label-lg">
                  Rent scooty or car
                </span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-light-outline-variant bg-light-surface-container-low">
        <div className="max-w-7xl mx-auto px-8 py-6 flex flex-wrap items-center justify-between gap-4">
          <p
            data-design-text-token="body-sm"
            className="font-body text-body-sm text-light-on-surface-variant"
          >
            Hopstay Explore · Original editorial guides, nearby stays, and local
            scooty/car rentals
          </p>
          <div className="flex items-center gap-6">
            <Link
              href="/"
              data-design-text-token="body-sm"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Home
            </Link>
            <Link
              href="/login"
              data-design-text-token="body-sm"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
