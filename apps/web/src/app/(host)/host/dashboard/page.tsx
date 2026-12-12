"use client";

import React, { useState } from "react";
import Link from "next/link";
import { hopstayApi } from "@/lib/hopstay-api";

interface HostStay {
  id: string;
  title: string;
  slug: string;
  area: string;
  scootiesNearby: string;
  nightlyInr: number;
  status: "Live" | "Paused";
  imageUrl: string;
}

interface HostCheckin {
  id: string;
  guest: string;
  stay: string;
  dates: string;
  payoutInr: number;
  status: "Confirmed" | "Pending ID";
}

const INITIAL_STAYS: HostStay[] = [
  {
    id: "stay-1",
    title: "Laterite Garden Villa",
    slug: "casa-mariposa-baga",
    area: "Assagao",
    scootiesNearby: "12 scooties within 500m",
    nightlyInr: 4200,
    status: "Live",
    imageUrl:
      "https://lh3.googleusercontent.com/aida/ALJJyrAV4ZBvwzsgupampeElnACHXP3mtGkdaWEYGv0y-EKLB26QnJb6p-kN3AqiYDUVOzoTnmQeJ8FECgZYXAxJ3upURynhFbB54ti5zY5QBD1AVISnTr3fEm63vPzBiNrdPmcnTJYyAIcG3zsuTizC6fSQR-TRqHcqEYlLP9IZflzQ8CWyMvQ5zV1A50B1mWcPmgAOVAeeXq-kkHQck8sqGRqnKqCVmVi1PLB-UwtVWhVtlHmUDaF4kNaG",
  },
  {
    id: "stay-2",
    title: "Palm Veranda Suite",
    slug: "casa-mariposa-baga",
    area: "Anjuna",
    scootiesNearby: "8 scooties within 300m",
    nightlyInr: 3400,
    status: "Live",
    imageUrl:
      "https://lh3.googleusercontent.com/aida/ALJJyrBRQay6zORY9mz-kMLvAz4vOMTR9bGD7zGBfWjU1I7QDl1hILduGwgTK6Cxy7Wo_EIAiiucbryh0tPwpm63u-7TG842JUtNRwsE_Of_Q-gQaCI-SRbXZxf6Tsu2LWp_RTK6VIX5FyLwECcFH-Fh8oVNIe-Guma-R_mUxzzac7wBpf5i2RX4ixzLmcrYWqaY8gRh-HCrK8OxXP6Yx2zUwC4onaz1gLwqKKwmVUcZvB4c_iVJ3eWitHV0YRPF",
  },
];

const INITIAL_CHECKINS: HostCheckin[] = [
  {
    id: "chk-1",
    guest: "Rohan Kulkarni",
    stay: "Laterite Garden Villa",
    dates: "12–14 Dec",
    payoutInr: 8148,
    status: "Confirmed",
  },
  {
    id: "chk-2",
    guest: "Meera Nair",
    stay: "Palm Veranda Suite",
    dates: "15–18 Dec",
    payoutInr: 9894,
    status: "Pending ID",
  },
];

export default function HostDashboardPage() {
  const [activeNav, setActiveNav] = useState<
    "overview" | "listings" | "checkins" | "payouts"
  >("overview");
  const [stays, setStays] = useState<HostStay[]>(INITIAL_STAYS);
  const [checkins, setCheckins] = useState<HostCheckin[]>(INITIAL_CHECKINS);
  const [showAddModal, setShowAddModal] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newArea, setNewArea] = useState("Assagao");
  const [newNightly, setNewNightly] = useState(3800);
  const [newScooties, setNewScooties] = useState("6 scooties within 400m");

  function handleToggleStayStatus(id: string) {
    setStays((prev) =>
      prev.map((stay) =>
        stay.id === id
          ? { ...stay, status: stay.status === "Live" ? "Paused" : "Live" }
          : stay
      )
    );
  }

  function handleVerifyCheckin(id: string) {
    setCheckins((prev) =>
      prev.map((row) =>
        row.id === id
          ? {
              ...row,
              status: row.status === "Pending ID" ? "Confirmed" : "Pending ID",
            }
          : row
      )
    );
  }

  async function handleAddStay(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    try {
      await hopstayApi.createPartnerProperty({
        title: newTitle.trim(),
        propertyType: "VILLA",
        categoryLabel: "Beachfront",
        locationLabel: newArea.trim() || "Goa",
        description: "Verified Hopstay property listing.",
        basePricePaise: (Number(newNightly) || 3800) * 100,
        cleaningFeePaise: 50000,
        maxGuests: 4,
        latitude: 15.5553,
        longitude: 73.7517,
      });
    } catch {
      // Fallback to local state when unauthenticated/offline
    }
    setStays((prev) => [
      {
        id: `stay-${Date.now()}`,
        title: newTitle.trim(),
        slug: "casa-mariposa-baga",
        area: newArea.trim() || "Goa",
        scootiesNearby: newScooties.trim() || "5 scooties within 500m",
        nightlyInr: Number(newNightly) || 3500,
        status: "Live",
        imageUrl: INITIAL_STAYS[0].imageUrl,
      },
      ...prev,
    ]);
    setNewTitle("");
    setShowAddModal(false);
  }

  return (
    <div className="min-h-screen w-full bg-light-surface flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 md:min-h-screen shrink-0 bg-light-surface-container-low border-b md:border-b-0 md:border-r border-light-outline-variant p-6 flex flex-col justify-between gap-8">
        <div className="flex flex-col gap-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-primary text-light-on-primary">
              <span
                className="material-symbols-outlined text-[20px]"
                aria-hidden="true"
              >
                villa
              </span>
            </span>
            <div className="flex flex-col">
              <span
                data-design-text-token="title-md"
                className="font-title text-title-md text-light-on-surface"
              >
                Hopstay Host
              </span>
              <span
                data-design-text-token="body-sm"
                className="font-body text-body-sm text-light-on-surface-variant"
              >
                Stay partner portal
              </span>
            </div>
          </Link>

          <nav aria-label="Host navigation" className="flex flex-col gap-1.5">
            <a
              href="#overview"
              onClick={() => setActiveNav("overview")}
              className={`flex items-center gap-3 rounded-full px-4 py-2.5 font-label text-label-lg transition-colors ${
                activeNav === "overview"
                  ? "bg-light-primary text-light-on-primary"
                  : "text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface"
              }`}
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                dashboard
              </span>
              <span data-design-text-token="label-lg">Overview</span>
            </a>
            <a
              href="#listings"
              onClick={() => setActiveNav("listings")}
              className={`flex items-center gap-3 rounded-full px-4 py-2.5 font-label text-label-lg transition-colors ${
                activeNav === "listings"
                  ? "bg-light-primary text-light-on-primary"
                  : "text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface"
              }`}
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                home_work
              </span>
              <span data-design-text-token="label-lg">My stays</span>
            </a>
            <a
              href="#checkins"
              onClick={() => setActiveNav("checkins")}
              className={`flex items-center gap-3 rounded-full px-4 py-2.5 font-label text-label-lg transition-colors ${
                activeNav === "checkins"
                  ? "bg-light-primary text-light-on-primary"
                  : "text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface"
              }`}
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                calendar_month
              </span>
              <span data-design-text-token="label-lg">Check-ins</span>
            </a>
            <a
              href="#payouts"
              onClick={() => setActiveNav("payouts")}
              className={`flex items-center gap-3 rounded-full px-4 py-2.5 font-label text-label-lg transition-colors ${
                activeNav === "payouts"
                  ? "bg-light-primary text-light-on-primary"
                  : "text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface"
              }`}
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                account_balance_wallet
              </span>
              <span data-design-text-token="label-lg">Payouts</span>
            </a>
          </nav>
        </div>

        <Link
          href="/account"
          className="flex items-center gap-3 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-3 hover:bg-light-surface-container transition-colors"
        >
          <img
            src="https://lh3.googleusercontent.com/aida/ALJJyrClhg9VPfsQcf7e2aPMSDUWLkE0Hy3HdpdpAihTINimZ1m9gH96dmzQQDd1ZGkvk_2l5WOZpbfYnsiFWgZ59tqDwm_R04C9jVKr-xc4qRlB222JhI_LkNTDgHyf758TI8DRiF_0ARZN4-N8dwMs79D6N86YvwHiQJEVfzVU3bVHlx5k_oVj7AdDnyvSToHjbwDpr3S_qTgN-VmdjZopwKNpzC08FzAZn7hlHCNCW54gdZrXFB3q9WOVvzY3QQ"
            alt="Host Ananya"
            className="w-10 h-10 rounded-full object-cover shrink-0"
          />
          <div className="flex flex-col">
            <span
              data-design-text-token="label-lg"
              className="font-label text-label-lg text-light-on-surface"
            >
              Ananya Deshmukh
            </span>
            <span
              data-design-text-token="body-sm"
              className="font-body text-body-sm text-light-on-surface-variant"
            >
              Superhost · Goa
            </span>
          </div>
        </Link>
      </aside>

      {/* Main Content */}
      <main id="overview" className="flex-1 p-6 md:p-8 flex flex-col gap-8">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1
              data-design-text-token="headline-lg"
              className="font-headline text-headline-lg text-light-on-surface"
            >
              Welcome back, Ananya
            </h1>
            <p
              data-design-text-token="body-md"
              className="font-body text-body-md text-light-on-surface-variant"
            >
              Manage your villas, upcoming guest check-ins, and monthly payouts.
            </p>
          </div>
          <button
            data-component-id="button-primary"
            data-component-type="button"
            data-component-variant="primary"
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-light-primary px-5 py-2.5 text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors cursor-pointer"
          >
            <span
              className="material-symbols-outlined text-[18px]"
              aria-hidden="true"
            >
              add
            </span>
            <span data-design-text-token="label-lg">Add new stay</span>
          </button>
        </header>

        {/* KPI Cards */}
        <section
          id="payouts"
          aria-label="Host metrics"
          className="grid grid-cols-1 sm:grid-cols-3 gap-6"
        >
          <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-1">
            <span
              data-design-text-token="label-md"
              className="font-label text-label-md text-light-on-surface-variant"
            >
              December earnings
            </span>
            <span
              data-design-text-token="headline-md"
              className="font-headline text-headline-md text-light-on-surface tabular-nums"
            >
              ₹1,42,800
            </span>
          </div>
          <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-1">
            <span
              data-design-text-token="label-md"
              className="font-label text-label-md text-light-on-surface-variant"
            >
              Occupancy rate
            </span>
            <span
              data-design-text-token="headline-md"
              className="font-headline text-headline-md text-light-secondary tabular-nums"
            >
              84%
            </span>
          </div>
          <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-1">
            <span
              data-design-text-token="label-md"
              className="font-label text-label-md text-light-on-surface-variant"
            >
              Guest rating
            </span>
            <span
              data-design-text-token="headline-md"
              className="font-headline text-headline-md text-light-primary tabular-nums"
            >
              4.94
            </span>
          </div>
        </section>

        {/* My Listed Stays */}
        <section id="listings" className="flex flex-col gap-4">
          <h2
            data-design-text-token="headline-sm"
            className="font-headline text-headline-sm text-light-on-surface"
          >
            Your active stays
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {stays.map((stay) => (
              <article
                key={stay.id}
                className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex items-center gap-4"
              >
                <img
                  src={stay.imageUrl}
                  alt={stay.title}
                  className="w-28 h-24 rounded object-cover shrink-0"
                />
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/stays/${stay.slug}`}
                      data-design-text-token="title-md"
                      className="font-title text-title-md text-light-on-surface hover:text-light-primary truncate"
                    >
                      {stay.title}
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleToggleStayStatus(stay.id)}
                      className={`rounded-full px-2.5 py-0.5 font-label text-label-md shrink-0 cursor-pointer transition-colors ${
                        stay.status === "Live"
                          ? "bg-light-secondary-container text-light-on-secondary-container"
                          : "bg-light-surface-container-high text-light-on-surface-variant"
                      }`}
                    >
                      {stay.status}
                    </button>
                  </div>
                  <p
                    data-design-text-token="body-sm"
                    className="font-body text-body-sm text-light-on-surface-variant"
                  >
                    {stay.area} · {stay.scootiesNearby}
                  </p>
                  <p
                    data-design-text-token="mono-md"
                    className="font-mono text-mono-md text-light-on-surface tabular-nums mt-1"
                  >
                    ₹{stay.nightlyInr.toLocaleString("en-IN")} / night
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Upcoming Check-ins Table */}
        <section
          id="checkins"
          className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-light-outline-variant flex items-center justify-between">
            <h2
              data-design-text-token="headline-sm"
              className="font-headline text-headline-sm text-light-on-surface"
            >
              Upcoming check-ins
            </h2>
            <span
              data-design-text-token="body-sm"
              className="font-body text-body-sm text-light-on-surface-variant"
            >
              Next 7 days
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                  <th className="px-6 py-3 font-label text-label-md text-light-on-surface-variant">
                    Guest
                  </th>
                  <th className="px-6 py-3 font-label text-label-md text-light-on-surface-variant">
                    Stay
                  </th>
                  <th className="px-6 py-3 font-label text-label-md text-light-on-surface-variant">
                    Dates
                  </th>
                  <th className="px-6 py-3 font-label text-label-md text-light-on-surface-variant">
                    Payout
                  </th>
                  <th className="px-6 py-3 font-label text-label-md text-light-on-surface-variant">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {checkins.map((row) => (
                  <tr key={row.id}>
                    <td className="px-6 py-4 font-title text-title-md text-light-on-surface">
                      {row.guest}
                    </td>
                    <td className="px-6 py-4 font-body text-body-md text-light-on-surface-variant">
                      {row.stay}
                    </td>
                    <td className="px-6 py-4 font-mono text-mono-sm text-light-on-surface tabular-nums">
                      {row.dates}
                    </td>
                    <td className="px-6 py-4 font-mono text-mono-sm text-light-on-surface tabular-nums">
                      ₹{row.payoutInr.toLocaleString("en-IN")}
                    </td>
                    <td className="px-6 py-4">
                      <button
                        type="button"
                        onClick={() => handleVerifyCheckin(row.id)}
                        title="Click to toggle ID verification status"
                        className={`rounded-full px-3 py-1 font-label text-label-md cursor-pointer transition-colors ${
                          row.status === "Confirmed"
                            ? "bg-light-secondary-container text-light-on-secondary-container"
                            : "bg-light-surface-container-high text-light-on-surface hover:bg-light-surface-variant"
                        }`}
                      >
                        {row.status}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Add New Stay Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-stay-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2
                id="add-stay-title"
                className="font-headline text-headline-sm text-light-on-surface"
              >
                Add new stay
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-light-surface-container text-light-on-surface-variant cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">
                  close
                </span>
              </button>
            </div>

            <form onSubmit={handleAddStay} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="stay-title"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Stay name
                </label>
                <input
                  id="stay-title"
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., Casa Banyan Courtyard"
                  className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="stay-area"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    Area
                  </label>
                  <input
                    id="stay-area"
                    type="text"
                    value={newArea}
                    onChange={(e) => setNewArea(e.target.value)}
                    className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="stay-rate"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    Nightly rate (₹)
                  </label>
                  <input
                    id="stay-rate"
                    type="number"
                    min={500}
                    value={newNightly}
                    onChange={(e) => setNewNightly(Number(e.target.value))}
                    className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-mono-md text-light-on-surface focus:outline-none focus:border-light-primary"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="stay-scooties"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Nearby rental hub note
                </label>
                <input
                  id="stay-scooties"
                  type="text"
                  value={newScooties}
                  onChange={(e) => setNewScooties(e.target.value)}
                  className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-full border border-light-outline-variant px-4 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-light-primary px-5 py-2 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container cursor-pointer"
                >
                  Publish stay
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
