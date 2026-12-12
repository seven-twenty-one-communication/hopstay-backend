"use client";

import React, { useState } from "react";
import Link from "next/link";

export type TripsSavedTab = "all" | "trips" | "saved";

interface SavedPlace {
  id: string;
  category: string;
  categoryTone: "primary" | "secondary";
  title: string;
  subtitle: string;
  imageUrl: string;
  alt: string;
  href: string;
}

const INITIAL_SAVED_PLACES: SavedPlace[] = [
  {
    id: "artjuna-cafe",
    category: "Breakfast & Brunch",
    categoryTone: "primary",
    title: "Artjuna Garden Café",
    subtitle: "Anjuna · 8:00 AM–10:00 PM",
    imageUrl:
      "https://lh3.googleusercontent.com/aida/ALJJyrANgCjAa47ZmhaB4aB7pHFPWqimIAAxpGK1rAL3jeaYz62lNHehngV-YRnbDmzojUhb2-N7qUurG3qk68qP9bwAcZWMP6_s4iaRtfiMl-JJYqg53hOinDDotPg7aqExYGW5NIHWly8j9pcmFSM7lFlet2OiA8BFCIZos3B71CeENzns97NyWYweWl3kYMdd00bo80m-sw2ePw_8OmEYBPdZmMoBBJDmkhtdkauyxZVSeW7zBTkvalVqOw",
    alt: "Artjuna Garden Cafe",
    href: "/destinations/baga-beach-goa",
  },
  {
    id: "dudhsagar-falls",
    category: "Waterfall · Family",
    categoryTone: "secondary",
    title: "Dudhsagar Falls",
    subtitle: "Mollem, South Goa",
    imageUrl:
      "https://lh3.googleusercontent.com/aida/ALJJyrBUO0WUs-I5lHS7h7worWhpB92DBKbaoKlas1vSdY92O_XJTnqPj2zWuk1bf4dcWSEbG1XwIAckdLTFjnI6ZTYSkF3sQ8BCKQO9JVVDJN9G2Emonf5bHzJ4NvDnwO2TSqZ6Dtcda6Yvc4IigZwbcxkqGVujMqHPTUzdzp3f9Q__1XKVXYLKO2EoqLf7jxpdolR30g1FFRSUHbqud3LR5P0zNu697KDnorDpeJQ2VeEfrbkqjTcFMu0PBAglNJo5",
    alt: "Dudhsagar Falls",
    href: "/destinations/baga-beach-goa",
  },
  {
    id: "chapora-fort",
    category: "Viewpoint · Fort",
    categoryTone: "primary",
    title: "Chapora Fort Sunset",
    subtitle: "Vagator, North Goa",
    imageUrl:
      "https://lh3.googleusercontent.com/aida/ALJJyrBLLGFVw0d5mcoOTPJFeM0mPWqEvTGc6AxFPhLUCYcmuUwcY4Z1uQxw_2BkN5BqHjXramXpiRjmpSJMy3YBz-4oNMCwkUgk8o-DEF2w6aN0fPGfnioZgxg03vKq5VJ6iSoVBQanbhcyzh3y2VWf2UOov4FCXq6h6LY269L18AxHsty8tkBaHQwwHpTG3a83QJDYVLQ-Xd1nhxUWthnLKMKiGW3XQqAstBveMxxC5c2aDzB1XVKntQ8aM2w",
    alt: "Chapora Fort Sunset",
    href: "/destinations/baga-beach-goa",
  },
];

interface TripsAndSavedProps {
  defaultTab?: TripsSavedTab;
}

export function TripsAndSaved({ defaultTab = "all" }: TripsAndSavedProps) {
  const [activeTab, setActiveTab] = useState<TripsSavedTab>(defaultTab);
  const [savedIds, setSavedIds] = useState<string[]>(
    INITIAL_SAVED_PLACES.map((place) => place.id)
  );

  const savedPlaces = INITIAL_SAVED_PLACES.filter((place) =>
    savedIds.includes(place.id)
  );

  function toggleSavedPlace(id: string) {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function restoreSavedPlaces() {
    setSavedIds(INITIAL_SAVED_PLACES.map((place) => place.id));
  }

  const showTripsSection = activeTab === "all" || activeTab === "trips";
  const showSavedSection = activeTab === "all" || activeTab === "saved";

  return (
    <div className="min-h-screen w-full bg-light-surface flex flex-col">
      {/* Web Header */}
      <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-8 py-4 flex items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-primary text-light-on-primary">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                explore
              </span>
            </span>
            <span className="font-headline text-headline-sm text-light-on-surface">
              Hopstay
            </span>
          </Link>

          <nav aria-label="Global actions" className="flex items-center gap-6 shrink-0">
            <Link
              href="/"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface"
            >
              Home
            </Link>
            <Link
              href="/destinations/baga-beach-goa"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface"
            >
              Explore Goa
            </Link>
            <Link
              href="/trips"
              className="font-label text-label-lg text-light-primary"
            >
              Trips &amp; Saved
            </Link>
            <Link
              href="/askme"
              className="inline-flex items-center justify-center gap-2 h-10 rounded-full bg-light-tertiary px-4 text-light-on-tertiary font-label text-label-lg hover:bg-light-tertiary-container"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                auto_awesome
              </span>
              <span>Ask Me</span>
            </Link>
            <Link
              href="/account"
              aria-label="Account and profile"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low"
            >
              <span className="material-symbols-outlined text-[20px]">person</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-8 py-8 flex flex-col gap-10">
        {/* Page Heading */}
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-headline-lg text-light-on-surface">
                Your trips &amp; saved places
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                North Goa Weekend · 12–14 Dec 2026
              </p>
            </div>
            <Link
              href="/destinations/baga-beach-goa"
              className="inline-flex items-center gap-2 rounded-full bg-light-surface-container-lowest border border-light-outline-variant px-4 py-2 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container-low"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add
              </span>
              <span>Add more Goa places</span>
            </Link>
          </div>

          {/* Interactive View Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Trips and saved filter">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "all"}
              onClick={() => setActiveTab("all")}
              className={`h-9 px-4 rounded-full font-label text-label-md transition-colors cursor-pointer ${
                activeTab === "all"
                  ? "bg-light-primary text-light-on-primary"
                  : "bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface"
              }`}
            >
              All ({2 + savedPlaces.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "trips"}
              onClick={() => setActiveTab("trips")}
              className={`h-9 px-4 rounded-full font-label text-label-md transition-colors cursor-pointer ${
                activeTab === "trips"
                  ? "bg-light-primary text-light-on-primary"
                  : "bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface"
              }`}
            >
              Upcoming trips (2)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "saved"}
              onClick={() => setActiveTab("saved")}
              className={`h-9 px-4 rounded-full font-label text-label-md transition-colors cursor-pointer ${
                activeTab === "saved"
                  ? "bg-light-primary text-light-on-primary"
                  : "bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface"
              }`}
            >
              Saved places ({savedPlaces.length})
            </button>
          </div>
        </div>

        {/* Upcoming Stay + Standalone Ride */}
        {showTripsSection && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            <article className="h-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden flex flex-col justify-between">
              <div className="p-6 flex items-start gap-4">
                <img
                  src="https://lh3.googleusercontent.com/aida/ALJJyrAV4ZBvwzsgupampeElnACHXP3mtGkdaWEYGv0y-EKLB26QnJb6p-kN3AqiYDUVOzoTnmQeJ8FECgZYXAxJ3upURynhFbB54ti5zY5QBD1AVISnTr3fEm63vPzBiNrdPmcnTJYyAIcG3zsuTizC6fSQR-TRqHcqEYlLP9IZflzQ8CWyMvQ5zV1A50B1mWcPmgAOVAeeXq-kkHQck8sqGRqnKqCVmVi1PLB-UwtVWhVtlHmUDaF4kNaG"
                  alt="Laterite Garden Villa"
                  className="w-28 h-24 rounded object-cover shrink-0"
                />
                <div className="flex flex-col gap-1.5 flex-1">
                  <span className="inline-flex w-fit rounded-full bg-light-secondary-container px-3 py-0.5 font-label text-label-md text-light-on-secondary-container">
                    Stay confirmed
                  </span>
                  <h2 className="font-headline text-headline-sm text-light-on-surface">
                    Laterite Garden Villa
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Assagao, North Goa · Check-in 12 Dec, 2:00 PM
                  </p>
                </div>
              </div>
              <div className="px-6 py-4 bg-light-surface-container-low border-t border-light-outline-variant flex items-center justify-between">
                <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  ₹9,050 total (2 nights)
                </span>
                <Link
                  href="/stays/casa-mariposa-baga"
                  className="font-label text-label-lg text-light-primary hover:underline"
                >
                  View stay details
                </Link>
              </div>
            </article>

            <article className="h-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden flex flex-col justify-between">
              <div className="p-6 flex items-start gap-4">
                <img
                  src="https://lh3.googleusercontent.com/aida/ALJJyrCHlTlao7U3oLOhnm3xJm6XJ-CWCahOnnsi6qbmv2Bu6MVVcXo0vh6DJW-R_SJ7oVjUB2zUqGVJkEkQtZfKzXFnuadWGGXIhqjpCxQf6NCo-mqsk7QXAINjtUz1y_WbrVHTkChBY4SigfxVDr2k4m4Qlxe4cwab_xP5FAREqPxdF1O1S0bz4Q6FM0pB2WugwAXI2BaeqoVuCRJNFPF7RyVwIWsOfry61fu0_J5wRg_PoaobL4mV5Q33_HYC-Pgk"
                  alt="Honda Activa 6G"
                  className="w-28 h-24 rounded object-cover shrink-0"
                />
                <div className="flex flex-col gap-1.5 flex-1">
                  <span className="inline-flex w-fit rounded-full bg-light-secondary-container px-3 py-0.5 font-label text-label-md text-light-on-secondary-container">
                    Standalone ride · 250m from stay
                  </span>
                  <h2 className="font-headline text-headline-sm text-light-on-surface">
                    Honda Activa 6G
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Assagao Main Lane Hub · Pickup 12 Dec, 9:00 AM
                  </p>
                </div>
              </div>
              <div className="px-6 py-4 bg-light-surface-container-low border-t border-light-outline-variant flex items-center justify-between">
                <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  ₹998 total (2 days)
                </span>
                <Link
                  href="/rides"
                  className="font-label text-label-lg text-light-secondary hover:underline"
                >
                  View pickup pass
                </Link>
              </div>
            </article>
          </section>
        )}

        {/* Saved Attractions & Dining */}
        {showSavedSection && (
          <section className="flex flex-col gap-5">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Saved places &amp; dining
              </h2>
              <span className="font-body text-body-md text-light-on-surface-variant">
                {savedPlaces.length} saved in Goa
              </span>
            </div>

            {savedPlaces.length === 0 ? (
              <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-8 text-center flex flex-col items-center gap-3">
                <span className="material-symbols-outlined text-[32px] text-light-outline">
                  favorite_border
                </span>
                <p className="font-title text-title-md text-light-on-surface">
                  No saved places yet
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
                  Save cafés, beaches, and viewpoints while exploring Goa to keep your weekend shortlist ready.
                </p>
                <div className="flex flex-wrap items-center gap-3 mt-1">
                  <button
                    type="button"
                    onClick={restoreSavedPlaces}
                    className="h-10 px-5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors cursor-pointer"
                  >
                    Restore Goa shortlist
                  </button>
                  <Link
                    href="/destinations/baga-beach-goa"
                    className="h-10 px-5 rounded-full bg-light-surface-container-low border border-light-outline-variant inline-flex items-center font-label text-label-lg text-light-on-surface hover:bg-light-surface-container"
                  >
                    Explore Goa
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
                {savedPlaces.map((place) => (
                  <article
                    key={place.id}
                    className="h-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden flex flex-col group"
                  >
                    <div className="aspect-[4/3] w-full bg-light-surface-container relative">
                      <Link href={place.href} className="block w-full h-full">
                        <img
                          src={place.imageUrl}
                          alt={place.alt}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                        />
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleSavedPlace(place.id)}
                        aria-label={`Remove ${place.title} from saved places`}
                        className="absolute top-3 right-3 w-9 h-9 rounded-full bg-light-surface-container-lowest/90 backdrop-blur border border-light-outline-variant/60 flex items-center justify-center text-light-primary hover:bg-light-surface-container-lowest transition-colors cursor-pointer"
                      >
                        <span
                          className="material-symbols-outlined text-[20px]"
                          style={{
                            fontVariationSettings: "'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 24",
                          }}
                        >
                          favorite
                        </span>
                      </button>
                    </div>
                    <Link href={place.href} className="p-4 flex flex-col gap-1 flex-1">
                      <span
                        className={`font-label text-label-md ${
                          place.categoryTone === "secondary"
                            ? "text-light-secondary"
                            : "text-light-primary"
                        }`}
                      >
                        {place.category}
                      </span>
                      <h3 className="font-title text-title-md text-light-on-surface group-hover:text-light-primary transition-colors">
                        {place.title}
                      </h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {place.subtitle}
                      </p>
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-light-outline-variant bg-light-surface-container-low">
        <div className="max-w-7xl mx-auto px-8 py-6 flex flex-wrap items-center justify-between gap-4">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Hopstay · Stays, nearby scooties &amp; cars, and destination guides
          </p>
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Home
            </Link>
            <Link
              href="/destinations/baga-beach-goa"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Explore Goa
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
