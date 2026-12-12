"use client";

import React, { useState } from "react";
import Link from "next/link";

type VehicleType = "scooty" | "car";

const VEHICLE_DATA: Record<
  VehicleType,
  {
    rate: string;
    subtotal: string;
    total: string;
    ctaLabel: string;
    pickupHub: string;
    guideText: string;
  }
> = {
  scooty: {
    rate: "₹499",
    subtotal: "₹998",
    total: "₹998",
    ctaLabel: "Confirm scooty booking",
    pickupHub: "Assagao Main Lane Hub (250m)",
    guideText:
      "Show your DigiLocker driving license at the Assagao Main Lane Hub to unlock in under 2 minutes. Two clean helmets are stored under the seat.",
  },
  car: {
    rate: "₹1,850",
    subtotal: "₹3,700",
    total: "₹3,700",
    ctaLabel: "Confirm car booking",
    pickupHub: "Madikeri Hub (600m)",
    guideText:
      "Show your DigiLocker driving license at the Madikeri Hub to unlock in under 2 minutes. Unlimited kilometers and 24×7 roadside assistance are included.",
  },
};

export default function RidesPage() {
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType>("scooty");
  const activeData = VEHICLE_DATA[selectedVehicle];

  return (
    <div className="min-h-screen w-full bg-light-surface text-light-on-surface font-body antialiased flex flex-col">
      {/* Web Header */}
      <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-8 py-4 flex items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              aria-label="Back to discovery"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low"
            >
              <span className="material-symbols-outlined text-[20px]">arrow_back</span>
            </Link>
            <Link href="/" className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-primary text-light-on-primary">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  explore
                </span>
              </span>
              <span className="font-headline text-headline-sm text-light-on-surface">Hopstay</span>
            </Link>
          </div>

          <nav aria-label="Global actions" className="flex items-center gap-4 shrink-0">
            <Link
              href="/"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface"
            >
              Stays
            </Link>
            <Link
              href="/trips"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface"
            >
              Trips
            </Link>
            <Link
              href="/askme"
              className="inline-flex items-center justify-center gap-2 h-10 rounded-full bg-light-tertiary px-4 text-light-on-tertiary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-tertiary-container"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                auto_awesome
              </span>
              <span>Ask Me</span>
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Focused Rental Flow */}
      <main className="max-w-6xl w-full mx-auto px-8 py-8 flex flex-col gap-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Book a nearby scooty or car
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Standalone vehicle rental—no stay booking required.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-light-surface-container-low p-1 border border-light-outline-variant">
            <button
              type="button"
              onClick={() => setSelectedVehicle("scooty")}
              aria-pressed={selectedVehicle === "scooty"}
              className={`web-veh-tab inline-flex items-center gap-2 rounded-full px-4 py-2 font-label text-label-lg cursor-pointer transition-colors duration-state-change ease-state-change ${
                selectedVehicle === "scooty"
                  ? "bg-light-secondary text-light-on-secondary"
                  : "text-light-on-surface-variant hover:text-light-on-surface"
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                two_wheeler
              </span>
              <span>Scooties</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedVehicle("car")}
              aria-pressed={selectedVehicle === "car"}
              className={`web-veh-tab inline-flex items-center gap-2 rounded-full px-4 py-2 font-label text-label-lg cursor-pointer transition-colors duration-state-change ease-state-change ${
                selectedVehicle === "car"
                  ? "bg-light-secondary text-light-on-secondary"
                  : "text-light-on-surface-variant hover:text-light-on-surface"
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                directions_car
              </span>
              <span>Cars</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Vehicle Details & Pickup */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <section
              id="web-veh-scooty"
              hidden={selectedVehicle !== "scooty"}
              className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden"
            >
              <div className="aspect-[4/3] w-full bg-light-surface-container">
                <img
                  src="https://lh3.googleusercontent.com/aida/ALJJyrCHlTlao7U3oLOhnm3xJm6XJ-CWCahOnnsi6qbmv2Bu6MVVcXo0vh6DJW-R_SJ7oVjUB2zUqGVJkEkQtZfKzXFnuadWGGXIhqjpCxQf6NCo-mqsk7QXAINjtUz1y_WbrVHTkChBY4SigfxVDr2k4m4Qlxe4cwab_xP5FAREqPxdF1O1S0bz4Q6FM0pB2WugwAXI2BaeqoVuCRJNFPF7RyVwIWsOfry61fu0_J5wRg_PoaobL4mV5Q33_HYC-Pgk"
                  alt="Honda Activa 6G parked on sunlit coastal lane"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex flex-col gap-2">
                <span className="inline-flex w-fit items-center rounded-full bg-light-secondary-container px-3 py-0.5 font-label text-label-md text-light-on-secondary-container">
                  250m from Assagao stays
                </span>
                <h2 className="font-headline text-headline-md text-light-on-surface mt-1">
                  Honda Activa 6G
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  2 ISI helmets included · Automatic transmission · Full tank at pickup · Zero
                  security deposit
                </p>
              </div>
            </section>

            <section
              id="web-veh-car"
              hidden={selectedVehicle !== "car"}
              className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden"
            >
              <div className="aspect-[4/3] w-full bg-light-surface-container">
                <img
                  src="https://lh3.googleusercontent.com/aida/ALJJyrCS99gkNOhIXXQg1OUEFgJ5ESVeZRaR-3i2FXuZKx9QGlHtx7JSarmNorI1ovlaOrljWE4EAm7EgHfWs8B71ZeI8PqjKN7dlzvEjnwIh_uxeraYpF0a2vuaKZW1grMl6NtgZ3C9C9gb1TUjsUyz-jLVEnuD0KPmQTw1afWH1yzWAsk4LOE1YpULci-SFCZYlTyJWJ9QMPSOgOtdDQpvXg_l_WOxkE9jQQZofxexLOlKLm8I7N2IFmSw6g"
                  alt="Compact silver hill SUV"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex flex-col gap-2">
                <span className="inline-flex w-fit items-center rounded-full bg-light-secondary-container px-3 py-0.5 font-label text-label-md text-light-on-secondary-container">
                  600m from Madikeri hub
                </span>
                <h2 className="font-headline text-headline-md text-light-on-surface mt-1">
                  Compact Hill SUV
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  5 seats · Automatic transmission · Unlimited kilometers · Roadside assistance
                  included
                </p>
              </div>
            </section>

            {/* AI License & Route Tip */}
            <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 flex items-start gap-3">
              <span
                className="material-symbols-outlined text-[22px] text-light-tertiary shrink-0 mt-0.5"
                aria-hidden="true"
              >
                auto_awesome
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="font-title text-title-md text-light-on-surface">
                  Hopstay AI Pickup Guide
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {activeData.guideText}
                </p>
              </div>
            </section>
          </div>

          {/* Right Column: Standalone Rental Summary */}
          <aside className="lg:col-span-5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-5 sticky top-24">
            <div className="flex items-baseline justify-between gap-2">
              <p
                id="web-veh-rate"
                className="font-headline text-headline-md text-light-on-surface tabular-nums"
              >
                {activeData.rate}{" "}
                <span className="font-body text-body-md text-light-on-surface-variant">/ day</span>
              </p>
              <span className="font-label text-label-md text-light-secondary">
                Instant pickup
              </span>
            </div>

            <div className="grid grid-cols-2 rounded bg-light-surface-container-low border border-light-outline-variant overflow-hidden">
              <div className="p-3 border-r border-b border-light-outline-variant">
                <span className="block font-label text-label-md text-light-on-surface-variant">
                  Pickup
                </span>
                <span className="font-body text-body-md text-light-on-surface tabular-nums">
                  12 Dec, 09:00
                </span>
              </div>
              <div className="p-3 border-b border-light-outline-variant">
                <span className="block font-label text-label-md text-light-on-surface-variant">
                  Drop-off
                </span>
                <span className="font-body text-body-md text-light-on-surface tabular-nums">
                  14 Dec, 18:00
                </span>
              </div>
              <div className="col-span-2 p-3">
                <span className="block font-label text-label-md text-light-on-surface-variant">
                  Pickup hub
                </span>
                <span className="font-body text-body-md text-light-on-surface">
                  {activeData.pickupHub}
                </span>
              </div>
            </div>

            <Link
              href="/checkout/demo-booking?mode=ride"
              id="web-veh-cta"
              className="w-full inline-flex items-center justify-center rounded-full bg-light-secondary px-6 py-3.5 text-light-on-secondary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:opacity-90"
            >
              <span>{activeData.ctaLabel}</span>
            </Link>

            <div className="flex flex-col gap-2 pt-3 border-t border-light-outline-variant">
              <div className="flex items-center justify-between">
                <span className="font-body text-body-md text-light-on-surface-variant">
                  2 days rental
                </span>
                <span
                  id="web-veh-subtotal"
                  className="font-mono text-mono-md text-light-on-surface tabular-nums"
                >
                  {activeData.subtotal}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-body text-body-md text-light-on-surface-variant">
                  Helmets &amp; roadside cover
                </span>
                <span className="font-mono text-mono-md text-light-secondary tabular-nums">
                  Included
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant">
                <span className="font-title text-title-md text-light-on-surface">Total</span>
                <span
                  id="web-veh-total"
                  className="font-mono text-mono-md text-light-on-surface tabular-nums"
                >
                  {activeData.total}
                </span>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-light-outline-variant bg-light-surface-container-low">
        <div className="max-w-7xl mx-auto px-8 py-6 flex flex-wrap items-center justify-between gap-4">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Hopstay · Stays, nearby scooties &amp; cars, and AI trip planning
          </p>
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Explore Stays
            </Link>
            <Link
              href="/stays/casa-mariposa-baga"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Stay Detail
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
