"use client";

import React, { useState } from "react";
import Link from "next/link";
import { hopstayApi } from "@/lib/hopstay-api";

interface DestinationGuide {
  id: string;
  name: string;
  slug?: string;
  attractions: number;
  diningSummary: string;
  lastReviewed: string;
  status: "Published" | "In review";
}

const INITIAL_DESTINATIONS: DestinationGuide[] = [
  {
    id: "dest-goa",
    name: "Goa",
    slug: "baga-beach-goa",
    attractions: 34,
    diningSummary: "42 (38 verified)",
    lastReviewed: "04 Dec 2026",
    status: "Published",
  },
  {
    id: "dest-jaipur",
    name: "Jaipur",
    attractions: 28,
    diningSummary: "31 (29 verified)",
    lastReviewed: "29 Nov 2026",
    status: "Published",
  },
  {
    id: "dest-manali",
    name: "Manali",
    attractions: 22,
    diningSummary: "19 (17 verified)",
    lastReviewed: "21 Nov 2026",
    status: "Published",
  },
  {
    id: "dest-kerala",
    name: "Kerala (Alleppey & Munnar)",
    attractions: 26,
    diningSummary: "24 (18 verified)",
    lastReviewed: "02 Dec 2026",
    status: "In review",
  },
];

export default function AdminModerationPage() {
  const [activeNav, setActiveNav] = useState<
    "destinations" | "dining" | "itineraries" | "media"
  >("destinations");
  const [destinations, setDestinations] =
    useState<DestinationGuide[]>(INITIAL_DESTINATIONS);
  const [editingGuide, setEditingGuide] = useState<DestinationGuide | null>(
    null
  );
  const [showNewModal, setShowNewModal] = useState(false);

  const [newName, setNewName] = useState("");
  const [newAttractions, setNewAttractions] = useState(18);
  const [newDining, setNewDining] = useState("15 (12 verified)");

  const publishedCount =
    11 + destinations.filter((d) => d.status === "Published").length;
  const reviewQueueCount =
    5 + destinations.filter((d) => d.status === "In review").length;

  async function handlePublish(id: string) {
    if (/^[0-9a-f-]{36}$/i.test(id)) {
      try {
        await hopstayApi.publishCmsGuide(id);
      } catch {
        // Fallback to local state if offline
      }
    }
    setDestinations((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: "Published", lastReviewed: "12 Dec 2026" }
          : item
      )
    );
  }

  function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingGuide) return;
    setDestinations((prev) =>
      prev.map((item) => (item.id === editingGuide.id ? editingGuide : item))
    );
    setEditingGuide(null);
  }

  function handleCreateDestination(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setDestinations((prev) => [
      ...prev,
      {
        id: `dest-${Date.now()}`,
        name: newName.trim(),
        attractions: Number(newAttractions) || 12,
        diningSummary: newDining.trim() || "10 (8 verified)",
        lastReviewed: "12 Dec 2026",
        status: "In review",
      },
    ]);
    setNewName("");
    setShowNewModal(false);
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
                admin_panel_settings
              </span>
            </span>
            <div className="flex flex-col">
              <span
                data-design-text-token="title-md"
                className="font-title text-title-md text-light-on-surface"
              >
                Hopstay Admin
              </span>
              <span
                data-design-text-token="body-sm"
                className="font-body text-body-sm text-light-on-surface-variant"
              >
                Explore CMS
              </span>
            </div>
          </Link>

          <nav aria-label="Admin navigation" className="flex flex-col gap-1.5">
            <a
              href="#destinations"
              onClick={() => setActiveNav("destinations")}
              className={`flex items-center gap-3 rounded-full px-4 py-2.5 font-label text-label-lg transition-colors ${
                activeNav === "destinations"
                  ? "bg-light-primary text-light-on-primary"
                  : "text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface"
              }`}
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                public
              </span>
              <span data-design-text-token="label-lg">Destinations</span>
            </a>
            <a
              href="#dining"
              onClick={() => setActiveNav("dining")}
              className={`flex items-center gap-3 rounded-full px-4 py-2.5 font-label text-label-lg transition-colors ${
                activeNav === "dining"
                  ? "bg-light-primary text-light-on-primary"
                  : "text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface"
              }`}
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                restaurant
              </span>
              <span data-design-text-token="label-lg">Dining &amp; verify</span>
            </a>
            <a
              href="#itineraries"
              onClick={() => setActiveNav("itineraries")}
              className={`flex items-center gap-3 rounded-full px-4 py-2.5 font-label text-label-lg transition-colors ${
                activeNav === "itineraries"
                  ? "bg-light-primary text-light-on-primary"
                  : "text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface"
              }`}
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                route
              </span>
              <span data-design-text-token="label-lg">Itineraries</span>
            </a>
            <a
              href="#media"
              onClick={() => setActiveNav("media")}
              className={`flex items-center gap-3 rounded-full px-4 py-2.5 font-label text-label-lg transition-colors ${
                activeNav === "media"
                  ? "bg-light-primary text-light-on-primary"
                  : "text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface"
              }`}
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                photo_library
              </span>
              <span data-design-text-token="label-lg">Media rights</span>
            </a>
            <Link
              href="/host/dashboard"
              className="flex items-center gap-3 rounded-full px-4 py-2.5 text-light-on-surface-variant font-label text-label-lg hover:bg-light-surface-container hover:text-light-on-surface transition-colors"
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                villa
              </span>
              <span data-design-text-token="label-lg">Hosts &amp; stays</span>
            </Link>
            <Link
              href="/vendor/dashboard"
              className="flex items-center gap-3 rounded-full px-4 py-2.5 text-light-on-surface-variant font-label text-label-lg hover:bg-light-surface-container hover:text-light-on-surface transition-colors"
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                two_wheeler
              </span>
              <span data-design-text-token="label-lg">Ride partners</span>
            </Link>
          </nav>
        </div>

        <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-col gap-1">
          <span
            data-design-text-token="label-md"
            className="font-label text-label-md text-light-secondary"
          >
            Policy active
          </span>
          <p
            data-design-text-token="body-sm"
            className="font-body text-body-sm text-light-on-surface-variant"
          >
            Zero Google review storage. Editorial &amp; verified info separated.
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-8 flex flex-col gap-8">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1
              data-design-text-token="headline-lg"
              className="font-headline text-headline-lg text-light-on-surface"
            >
              Destination &amp; Explore CMS
            </h1>
            <p
              data-design-text-token="body-md"
              className="font-body text-body-md text-light-on-surface-variant"
            >
              Manage destinations, attractions, verified dining hours, and
              itineraries.
            </p>
          </div>
          <button
            data-component-id="button-primary"
            data-component-type="button"
            data-component-variant="primary"
            type="button"
            onClick={() => setShowNewModal(true)}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-light-primary px-5 py-2.5 text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors cursor-pointer"
          >
            <span
              className="material-symbols-outlined text-[18px]"
              aria-hidden="true"
            >
              add
            </span>
            <span data-design-text-token="label-lg">New destination</span>
          </button>
        </header>

        {/* KPI Strip */}
        <section
          aria-label="CMS overview metrics"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
        >
          <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-1">
            <span
              data-design-text-token="label-md"
              className="font-label text-label-md text-light-on-surface-variant"
            >
              Published destinations
            </span>
            <span
              data-design-text-token="headline-md"
              className="font-headline text-headline-md text-light-on-surface tabular-nums"
            >
              {publishedCount}
            </span>
          </div>
          <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-1">
            <span
              data-design-text-token="label-md"
              className="font-label text-label-md text-light-on-surface-variant"
            >
              Verified dining spots
            </span>
            <span
              data-design-text-token="headline-md"
              className="font-headline text-headline-md text-light-secondary tabular-nums"
            >
              128
            </span>
          </div>
          <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-1">
            <span
              data-design-text-token="label-md"
              className="font-label text-label-md text-light-on-surface-variant"
            >
              Needs 90-day review
            </span>
            <span
              data-design-text-token="headline-md"
              className="font-headline text-headline-md text-light-primary tabular-nums"
            >
              {reviewQueueCount}
            </span>
          </div>
          <div
            id="media"
            className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-1"
          >
            <span
              data-design-text-token="label-md"
              className="font-label text-label-md text-light-on-surface-variant"
            >
              Licensed photos
            </span>
            <span
              data-design-text-token="headline-md"
              className="font-headline text-headline-md text-light-on-surface tabular-nums"
            >
              412
            </span>
          </div>
        </section>

        {/* Destinations Table */}
        <section
          id="destinations"
          className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-light-outline-variant flex items-center justify-between">
            <h2
              data-design-text-token="headline-sm"
              className="font-headline text-headline-sm text-light-on-surface"
            >
              Destinations &amp; content freshness
            </h2>
            <span
              id="itineraries"
              data-design-text-token="body-sm"
              className="font-body text-body-sm text-light-on-surface-variant"
            >
              {destinations.length + 1} featured regions
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                  <th className="px-6 py-3 font-label text-label-md text-light-on-surface-variant">
                    Destination
                  </th>
                  <th className="px-6 py-3 font-label text-label-md text-light-on-surface-variant">
                    Attractions
                  </th>
                  <th className="px-6 py-3 font-label text-label-md text-light-on-surface-variant">
                    Dining (Verified)
                  </th>
                  <th className="px-6 py-3 font-label text-label-md text-light-on-surface-variant">
                    Last reviewed
                  </th>
                  <th className="px-6 py-3 font-label text-label-md text-light-on-surface-variant">
                    Status
                  </th>
                  <th className="px-6 py-3 font-label text-label-md text-light-on-surface-variant">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {destinations.map((dest) => (
                  <tr key={dest.id}>
                    <td className="px-6 py-4 font-title text-title-md text-light-on-surface">
                      {dest.slug ? (
                        <Link
                          href={`/destinations/${dest.slug}`}
                          className="hover:text-light-primary hover:underline"
                        >
                          {dest.name}
                        </Link>
                      ) : (
                        dest.name
                      )}
                    </td>
                    <td className="px-6 py-4 font-mono text-mono-sm text-light-on-surface tabular-nums">
                      {dest.attractions}
                    </td>
                    <td className="px-6 py-4 font-mono text-mono-sm text-light-on-surface tabular-nums">
                      {dest.diningSummary}
                    </td>
                    <td className="px-6 py-4 font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {dest.lastReviewed}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-3 py-1 font-label text-label-md ${
                          dest.status === "Published"
                            ? "bg-light-secondary-container text-light-on-secondary-container"
                            : "bg-light-surface-container-high text-light-on-surface"
                        }`}
                      >
                        {dest.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {dest.status === "In review" ? (
                        <button
                          type="button"
                          onClick={() => handlePublish(dest.id)}
                          className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
                        >
                          Publish
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditingGuide(dest)}
                          className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
                        >
                          Edit guide
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Editorial vs Verified Business Info Split */}
        <section id="dining" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-3">
            <span
              data-design-text-token="label-md"
              className="inline-flex w-fit rounded-full bg-light-surface-container-low border border-light-outline-variant px-3 py-0.5 font-label text-label-md text-light-primary"
            >
              Editorial layer
            </span>
            <h3
              data-design-text-token="headline-sm"
              className="font-headline text-headline-sm text-light-on-surface"
            >
              Artjuna Garden Café — Editorial note
            </h3>
            <p
              data-design-text-token="body-md"
              className="font-body text-body-md text-light-on-surface-variant"
            >
              Shaded Portuguese courtyard with fresh sourdough, shakshuka, and
              cold brew. Curated by Hopstay editors; no third-party review text
              stored.
            </p>
          </div>

          <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-3">
            <span
              data-design-text-token="label-md"
              className="inline-flex w-fit rounded-full bg-light-secondary-container px-3 py-0.5 font-label text-label-md text-light-on-secondary-container"
            >
              Verified business data
            </span>
            <h3
              data-design-text-token="headline-sm"
              className="font-headline text-headline-sm text-light-on-surface"
            >
              Verification &amp; external links
            </h3>
            <p
              data-design-text-token="body-md"
              className="font-body text-body-md text-light-on-surface-variant"
            >
              Hours: 8:00 AM–10:00 PM (checked 04 Dec 2026) · Price range: ₹900
              for two · External map &amp; review links attached.
            </p>
          </div>
        </section>
      </main>

      {/* Edit Guide Modal */}
      {editingGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2
                id="edit-guide-title"
                className="font-headline text-headline-sm text-light-on-surface"
              >
                Edit {editingGuide.name} guide
              </h2>
              <button
                type="button"
                onClick={() => setEditingGuide(null)}
                aria-label="Close modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-light-surface-container text-light-on-surface-variant cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">
                  close
                </span>
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="edit-attractions"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Attractions count
                </label>
                <input
                  id="edit-attractions"
                  type="number"
                  min={1}
                  value={editingGuide.attractions}
                  onChange={(e) =>
                    setEditingGuide({
                      ...editingGuide,
                      attractions: Number(e.target.value),
                    })
                  }
                  className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-mono-md text-light-on-surface focus:outline-none focus:border-light-primary"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="edit-dining"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Dining (Verified)
                </label>
                <input
                  id="edit-dining"
                  type="text"
                  value={editingGuide.diningSummary}
                  onChange={(e) =>
                    setEditingGuide({
                      ...editingGuide,
                      diningSummary: e.target.value,
                    })
                  }
                  className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-mono-md text-light-on-surface focus:outline-none focus:border-light-primary"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                {editingGuide.slug ? (
                  <Link
                    href={`/destinations/${editingGuide.slug}`}
                    className="font-label text-label-md text-light-tertiary hover:underline"
                  >
                    Preview live guide
                  </Link>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingGuide(null)}
                    className="rounded-full border border-light-outline-variant px-4 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-full bg-light-primary px-5 py-2 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container cursor-pointer"
                  >
                    Save guide
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Destination Modal */}
      {showNewModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-dest-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2
                id="new-dest-title"
                className="font-headline text-headline-sm text-light-on-surface"
              >
                New destination guide
              </h2>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                aria-label="Close modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-light-surface-container text-light-on-surface-variant cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">
                  close
                </span>
              </button>
            </div>

            <form
              onSubmit={handleCreateDestination}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="dest-name"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Destination / region
                </label>
                <input
                  id="dest-name"
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., Udaipur"
                  className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="dest-attractions"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    Attractions
                  </label>
                  <input
                    id="dest-attractions"
                    type="number"
                    min={1}
                    value={newAttractions}
                    onChange={(e) => setNewAttractions(Number(e.target.value))}
                    className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-mono-md text-light-on-surface focus:outline-none focus:border-light-primary"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="dest-dining"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    Dining (Verified)
                  </label>
                  <input
                    id="dest-dining"
                    type="text"
                    value={newDining}
                    onChange={(e) => setNewDining(e.target.value)}
                    className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-mono-md text-light-on-surface focus:outline-none focus:border-light-primary"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="rounded-full border border-light-outline-variant px-4 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-light-primary px-5 py-2 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container cursor-pointer"
                >
                  Create draft
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
