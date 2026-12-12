"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

type PaymentMethodKey = "upi" | "card";

export default function AccountPage() {
  const [fullName, setFullName] = useState("Aarav Mehta");
  const [email, setEmail] = useState("aarav.mehta@gmail.com");
  const [phone, setPhone] = useState("+91 98204 51290");
  const [homeCity, setHomeCity] = useState("Mumbai, Maharashtra");
  const [savedToast, setSavedToast] = useState(false);

  const [defaultPay, setDefaultPay] = useState<PaymentMethodKey>("upi");

  const [whatsappUpdates, setWhatsappUpdates] = useState(true);
  const [priceDropAlerts, setPriceDropAlerts] = useState(true);
  const [nearbyVehicles, setNearbyVehicles] = useState(true);

  useEffect(() => {
    if (!savedToast) return;
    const timer = setTimeout(() => setSavedToast(false), 2200);
    return () => clearTimeout(timer);
  }, [savedToast]);

  const initials = fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "AM";

  const shortCity = homeCity.split(",")[0]?.trim() || "Mumbai";

  return (
    <div id="top" className="min-h-screen bg-light-surface text-light-on-surface font-body antialiased">
      {/* Top Web Navigation */}
      <header className="sticky top-0 z-30 bg-light-surface/95 backdrop-blur border-b border-light-outline-variant/60">
        <div className="max-w-[1280px] mx-auto px-8 h-16 flex items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-light-primary" />
            <span className="font-headline text-headline-sm text-light-on-surface">
              Hopstay
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="flex items-center gap-2">
            <Link
              href="/"
              className="h-10 px-4 rounded-full flex items-center font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
            >
              <span>Explore</span>
            </Link>
            <Link
              href="/askme"
              className="h-10 px-4 rounded-full flex items-center gap-1.5 font-label text-label-md text-light-tertiary hover:bg-light-tertiary/10"
            >
              <span className="material-symbols-outlined text-[18px]">
                auto_awesome
              </span>
              <span>Ask Me</span>
            </Link>
            <Link
              href="/trips"
              className="h-10 px-4 rounded-full flex items-center font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
            >
              <span>Trips &amp; Saved</span>
            </Link>
            <Link
              href="/account"
              className="h-10 px-4 rounded-full bg-light-surface-variant/60 text-light-primary flex items-center font-label text-label-md"
            >
              <span>Profile</span>
            </Link>
          </nav>

          <Link
            href="/login"
            className="h-10 px-4 rounded-full bg-light-surface-container-low border border-light-outline-variant/70 flex items-center gap-1.5 font-label text-label-md text-light-on-surface whitespace-nowrap hover:bg-light-surface-container"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
            <span>Sign out</span>
          </Link>
        </div>
      </header>

      <main className="max-w-[1280px] mx-auto px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Traveler Summary & Portals */}
        <aside className="lg:col-span-4 space-y-5">
          <section className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/70 p-6 space-y-5">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center font-headline text-headline-md shrink-0">
                <span>{initials}</span>
              </div>
              <div className="min-w-0 space-y-1">
                <h1 className="font-headline text-headline-md text-light-on-surface truncate">
                  {fullName || "Aarav Mehta"}
                </h1>
                <p className="text-body-sm text-light-on-surface-variant">
                  Member since 2024 · {shortCity}
                </p>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-light-secondary-container/60 text-light-on-secondary-container font-label text-label-sm">
                  <span className="material-symbols-outlined text-[14px]">
                    verified
                  </span>
                  <span>DigiLocker verified</span>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 pt-4 border-t border-light-outline-variant/50 text-center">
              <Link
                href="/trips"
                className="p-2.5 rounded bg-light-surface-container-low hover:bg-light-surface-container"
              >
                <div className="font-headline text-headline-sm text-light-on-surface">
                  4
                </div>
                <div className="text-body-sm text-light-on-surface-variant">
                  Trips
                </div>
              </Link>
              <Link
                href="/trips"
                className="p-2.5 rounded bg-light-surface-container-low hover:bg-light-surface-container"
              >
                <div className="font-headline text-headline-sm text-light-primary">
                  2
                </div>
                <div className="text-body-sm text-light-on-surface-variant">
                  Upcoming
                </div>
              </Link>
              <Link
                href="/wishlist"
                className="p-2.5 rounded bg-light-surface-container-low hover:bg-light-surface-container"
              >
                <div className="font-headline text-headline-sm text-light-on-surface">
                  6
                </div>
                <div className="text-body-sm text-light-on-surface-variant">
                  Saved
                </div>
              </Link>
            </div>
          </section>

          {/* Partner Portals */}
          <section className="bg-light-surface-container-low rounded-lg border border-light-outline-variant/60 p-5 space-y-3">
            <h2 className="font-headline text-title-md text-light-on-surface">
              Partner portals
            </h2>
            <div className="space-y-2">
              <Link
                href="/host/dashboard"
                className="p-3 rounded bg-light-surface-container-lowest border border-light-outline-variant/60 flex items-center justify-between hover:border-light-primary"
              >
                <span className="font-label text-label-md text-light-on-surface">
                  Host Portal (Manage stays)
                </span>
                <span className="material-symbols-outlined text-[18px] text-light-on-surface-variant">
                  arrow_forward
                </span>
              </Link>
              <Link
                href="/vendor/dashboard"
                className="p-3 rounded bg-light-surface-container-lowest border border-light-outline-variant/60 flex items-center justify-between hover:border-light-secondary"
              >
                <span className="font-label text-label-md text-light-on-surface">
                  Scooty &amp; Car Provider Portal
                </span>
                <span className="material-symbols-outlined text-[18px] text-light-on-surface-variant">
                  arrow_forward
                </span>
              </Link>
            </div>
          </section>
        </aside>

        {/* Right Column: Account Settings */}
        <div className="lg:col-span-8 space-y-6">
          {/* Personal Info */}
          <section className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/70 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Personal information
              </h2>
              {savedToast && (
                <span className="font-label text-label-sm text-light-secondary">
                  Saved
                </span>
              )}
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
                  className="w-full h-11 px-3.5 rounded bg-light-surface-container-low border border-light-outline-variant/70 text-body-md text-light-on-surface focus:border-light-primary focus:ring-0 focus:outline-none"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Email address
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 px-3.5 rounded bg-light-surface-container-low border border-light-outline-variant/70 text-body-md text-light-on-surface focus:border-light-primary focus:ring-0 focus:outline-none"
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
                  className="w-full h-11 px-3.5 rounded bg-light-surface-container-low border border-light-outline-variant/70 font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-0 focus:outline-none"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Home city
                </span>
                <input
                  type="text"
                  value={homeCity}
                  onChange={(e) => setHomeCity(e.target.value)}
                  className="w-full h-11 px-3.5 rounded bg-light-surface-container-low border border-light-outline-variant/70 text-body-md text-light-on-surface focus:border-light-primary focus:ring-0 focus:outline-none"
                />
              </label>
            </div>
            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={() => setSavedToast(true)}
                className="h-10 px-5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors duration-state-change cursor-pointer"
              >
                <span>Save changes</span>
              </button>
            </div>
          </section>

          {/* DigiLocker KYC & Licence */}
          <section className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/70 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                DigiLocker KYC &amp; Driving Licence
              </h2>
              <span className="font-label text-label-sm text-light-secondary">
                Unlocks zero-deposit scooties &amp; cars
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded bg-light-surface-container-low border border-light-outline-variant/50 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[22px] text-light-secondary">
                    badge
                  </span>
                  <div>
                    <div className="font-label text-label-md text-light-on-surface">
                      Driving Licence (MCWG + LMV)
                    </div>
                    <div className="font-mono text-mono-sm text-light-on-surface-variant">
                      MH-02-2021-88412
                    </div>
                  </div>
                </div>
                <span
                  className="material-symbols-outlined text-[20px] text-light-secondary"
                  style={{
                    fontVariationSettings: "'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 24",
                  }}
                >
                  check_circle
                </span>
              </div>
              <div className="p-4 rounded bg-light-surface-container-low border border-light-outline-variant/50 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[22px] text-light-secondary">
                    fingerprint
                  </span>
                  <div>
                    <div className="font-label text-label-md text-light-on-surface">
                      Aadhaar e-KYC
                    </div>
                    <div className="font-mono text-mono-sm text-light-on-surface-variant">
                      •••• •••• 4910
                    </div>
                  </div>
                </div>
                <span
                  className="material-symbols-outlined text-[20px] text-light-secondary"
                  style={{
                    fontVariationSettings: "'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 24",
                  }}
                >
                  check_circle
                </span>
              </div>
            </div>
          </section>

          {/* Saved Payment Methods */}
          <section className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/70 p-6 space-y-4">
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              Saved payment methods
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setDefaultPay("upi")}
                className={`p-4 rounded border flex items-center justify-between text-left transition-colors cursor-pointer ${
                  defaultPay === "upi"
                    ? "border-light-primary bg-light-surface-variant/20"
                    : "border-light-outline-variant/70 bg-light-surface-container-lowest"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`material-symbols-outlined text-[20px] ${
                      defaultPay === "upi"
                        ? "text-light-primary"
                        : "text-light-on-surface-variant"
                    }`}
                  >
                    account_balance_wallet
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface">
                    aarav@okicici
                  </span>
                </div>
                <span
                  className={`font-label text-label-sm ${
                    defaultPay === "upi"
                      ? "text-light-primary"
                      : "text-light-on-surface-variant"
                  }`}
                >
                  {defaultPay === "upi" ? "Default" : "Set default"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setDefaultPay("card")}
                className={`p-4 rounded border flex items-center justify-between text-left transition-colors cursor-pointer ${
                  defaultPay === "card"
                    ? "border-light-primary bg-light-surface-variant/20"
                    : "border-light-outline-variant/70 bg-light-surface-container-lowest"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`material-symbols-outlined text-[20px] ${
                      defaultPay === "card"
                        ? "text-light-primary"
                        : "text-light-on-surface-variant"
                    }`}
                  >
                    credit_card
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface">
                    Visa •••• 8841
                  </span>
                </div>
                <span
                  className={`font-label text-label-sm ${
                    defaultPay === "card"
                      ? "text-light-primary"
                      : "text-light-on-surface-variant"
                  }`}
                >
                  {defaultPay === "card" ? "Default" : "Set default"}
                </span>
              </button>
            </div>
          </section>

          {/* Notification Preferences */}
          <section className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/70 p-6 space-y-3">
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              Notification &amp; travel preferences
            </h2>
            <div className="divide-y divide-light-outline-variant/50">
              <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
                <span className="text-body-md text-light-on-surface">
                  WhatsApp updates for check-in passes &amp; scooty pickup
                </span>
                <input
                  type="checkbox"
                  checked={whatsappUpdates}
                  onChange={(e) => setWhatsappUpdates(e.target.checked)}
                  className="rounded text-light-primary accent-light-primary focus:ring-light-primary"
                />
              </label>
              <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
                <span className="text-body-md text-light-on-surface">
                  Price drop alerts for Goa, Manali &amp; Coorg
                </span>
                <input
                  type="checkbox"
                  checked={priceDropAlerts}
                  onChange={(e) => setPriceDropAlerts(e.target.checked)}
                  className="rounded text-light-primary accent-light-primary focus:ring-light-primary"
                />
              </label>
              <label className="pt-3 flex items-center justify-between gap-4 cursor-pointer">
                <span className="text-body-md text-light-on-surface">
                  Show nearby scooty &amp; car availability on stay pages
                </span>
                <input
                  type="checkbox"
                  checked={nearbyVehicles}
                  onChange={(e) => setNearbyVehicles(e.target.checked)}
                  className="rounded text-light-primary accent-light-primary focus:ring-light-primary"
                />
              </label>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
