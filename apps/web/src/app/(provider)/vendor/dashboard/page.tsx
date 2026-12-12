"use client";

import React, { useState } from "react";
import Link from "next/link";
import { hopstayApi } from "@/lib/hopstay-api";

interface FleetVehicle {
  id: string;
  vehicle: string;
  category: "scooty" | "car";
  typeLabel: string;
  readyUnits: number;
  totalUnits: number;
  dailyRateInr: number;
  checklist: string;
}

const INITIAL_FLEET: FleetVehicle[] = [
  {
    id: "veh-1",
    vehicle: "Honda Activa 6G",
    category: "scooty",
    typeLabel: "Scooty · Automatic",
    readyUnits: 8,
    totalUnits: 12,
    dailyRateInr: 499,
    checklist: "2 helmets + full tank",
  },
  {
    id: "veh-2",
    vehicle: "TVS Jupiter 125",
    category: "scooty",
    typeLabel: "Scooty · Automatic",
    readyUnits: 4,
    totalUnits: 6,
    dailyRateInr: 549,
    checklist: "2 helmets + full tank",
  },
  {
    id: "veh-3",
    vehicle: "Compact Hill SUV",
    category: "car",
    typeLabel: "Car · 5 seats",
    readyUnits: 2,
    totalUnits: 4,
    dailyRateInr: 1850,
    checklist: "Inspected today",
  },
  {
    id: "veh-4",
    vehicle: "Swift Automatic",
    category: "car",
    typeLabel: "Car · 5 seats",
    readyUnits: 2,
    totalUnits: 3,
    dailyRateInr: 1450,
    checklist: "Inspected today",
  },
];

export default function VendorDashboardPage() {
  const [activeNav, setActiveNav] = useState<
    "fleet" | "pickups" | "checklist" | "payouts"
  >("fleet");
  const [fleet, setFleet] = useState<FleetVehicle[]>(INITIAL_FLEET);
  const [pickupHandedOver, setPickupHandedOver] = useState(false);
  const [returnCompleted, setReturnCompleted] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  const [newVehicleName, setNewVehicleName] = useState("");
  const [newCategory, setNewCategory] = useState<"scooty" | "car">("scooty");
  const [newUnits, setNewUnits] = useState(4);
  const [newRate, setNewRate] = useState(550);

  const scootiesReady = fleet
    .filter((item) => item.category === "scooty")
    .reduce((sum, item) => sum + item.readyUnits, 0);
  const carsReady = fleet
    .filter((item) => item.category === "car")
    .reduce((sum, item) => sum + item.readyUnits, 0);

  async function handleAddVehicle(e: React.FormEvent) {
    e.preventDefault();
    if (!newVehicleName.trim()) return;
    try {
      await hopstayApi.createVendorVehicle({
        vehicleType: newCategory === "scooty" ? "SCOOTER" : "CAR",
        title: newVehicleName.trim(),
        registrationPlate: `GA-03-T-${Math.floor(1000 + Math.random() * 9000)}`,
        pickupHubLabel: "Assagao Main Hub, North Goa",
        dailyRatePaise: (Number(newRate) || 499) * 100,
        securityDepositPaise: 0,
        latitude: 15.554,
        longitude: 73.755,
      });
    } catch {
      // Fallback to local state when unauthenticated/offline
    }
    setFleet((prev) => [
      {
        id: `veh-${Date.now()}`,
        vehicle: newVehicleName.trim(),
        category: newCategory,
        typeLabel:
          newCategory === "scooty" ? "Scooty · Automatic" : "Car · 5 seats",
        readyUnits: Number(newUnits) || 1,
        totalUnits: Number(newUnits) || 1,
        dailyRateInr: Number(newRate) || 499,
        checklist:
          newCategory === "scooty"
            ? "2 helmets + full tank"
            : "Inspected today",
      },
      ...prev,
    ]);
    setNewVehicleName("");
    setShowAddModal(false);
  }

  return (
    <div className="min-h-screen w-full bg-light-surface flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 md:min-h-screen shrink-0 bg-light-surface-container-low border-b md:border-b-0 md:border-r border-light-outline-variant p-6 flex flex-col justify-between gap-8">
        <div className="flex flex-col gap-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-secondary text-light-on-secondary">
              <span
                className="material-symbols-outlined text-[20px]"
                aria-hidden="true"
              >
                two_wheeler
              </span>
            </span>
            <div className="flex flex-col">
              <span
                data-design-text-token="title-md"
                className="font-title text-title-md text-light-on-surface"
              >
                Hopstay Rides
              </span>
              <span
                data-design-text-token="body-sm"
                className="font-body text-body-sm text-light-on-surface-variant"
              >
                Assagao Main Hub
              </span>
            </div>
          </Link>

          <nav
            aria-label="Rental provider navigation"
            className="flex flex-col gap-1.5"
          >
            <a
              href="#fleet"
              onClick={() => setActiveNav("fleet")}
              className={`flex items-center gap-3 rounded-full px-4 py-2.5 font-label text-label-lg transition-colors ${
                activeNav === "fleet"
                  ? "bg-light-secondary text-light-on-secondary"
                  : "text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface"
              }`}
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                garage
              </span>
              <span data-design-text-token="label-lg">Fleet overview</span>
            </a>
            <a
              href="#pickups"
              onClick={() => setActiveNav("pickups")}
              className={`flex items-center gap-3 rounded-full px-4 py-2.5 font-label text-label-lg transition-colors ${
                activeNav === "pickups"
                  ? "bg-light-secondary text-light-on-secondary"
                  : "text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface"
              }`}
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                key
              </span>
              <span data-design-text-token="label-lg">
                Pickups &amp; returns
              </span>
            </a>
            <a
              href="#checklist"
              onClick={() => setActiveNav("checklist")}
              className={`flex items-center gap-3 rounded-full px-4 py-2.5 font-label text-label-lg transition-colors ${
                activeNav === "checklist"
                  ? "bg-light-secondary text-light-on-secondary"
                  : "text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface"
              }`}
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                fact_check
              </span>
              <span data-design-text-token="label-lg">Helmet &amp; fuel</span>
            </a>
            <a
              href="#payouts"
              onClick={() => setActiveNav("payouts")}
              className={`flex items-center gap-3 rounded-full px-4 py-2.5 font-label text-label-lg transition-colors ${
                activeNav === "payouts"
                  ? "bg-light-secondary text-light-on-secondary"
                  : "text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface"
              }`}
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                payments
              </span>
              <span data-design-text-token="label-lg">Earnings</span>
            </a>
          </nav>
        </div>

        <Link
          href="/rides"
          className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-col gap-1 hover:bg-light-surface-container transition-colors"
        >
          <span
            data-design-text-token="label-md"
            className="font-label text-label-md text-light-secondary"
          >
            Hub distance
          </span>
          <p
            data-design-text-token="body-sm"
            className="font-body text-body-sm text-light-on-surface-variant"
          >
            250m from Laterite Garden Villa · 14 stays within 500m
          </p>
        </Link>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-8 flex flex-col gap-8">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1
              data-design-text-token="headline-lg"
              className="font-headline text-headline-lg text-light-on-surface"
            >
              Scooty &amp; Car Provider Portal
            </h1>
            <p
              data-design-text-token="body-md"
              className="font-body text-body-md text-light-on-surface-variant"
            >
              Track fleet availability, daily rates, DigiLocker KYC handovers,
              and hub earnings.
            </p>
          </div>
          <button
            data-component-id="button-secondary"
            data-component-type="button"
            data-component-variant="secondary"
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-light-secondary px-5 py-2.5 text-light-on-secondary font-label text-label-lg hover:opacity-90 cursor-pointer"
          >
            <span
              className="material-symbols-outlined text-[18px]"
              aria-hidden="true"
            >
              add
            </span>
            <span data-design-text-token="label-lg">Add vehicle</span>
          </button>
        </header>

        {/* KPI Cards */}
        <section
          id="payouts"
          aria-label="Fleet metrics"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
        >
          <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-1">
            <span
              data-design-text-token="label-md"
              className="font-label text-label-md text-light-on-surface-variant"
            >
              On road today
            </span>
            <span
              data-design-text-token="headline-md"
              className="font-headline text-headline-md text-light-on-surface tabular-nums"
            >
              {18 + (pickupHandedOver ? 1 : 0) - (returnCompleted ? 1 : 0)}
            </span>
          </div>
          <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-1">
            <span
              data-design-text-token="label-md"
              className="font-label text-label-md text-light-on-surface-variant"
            >
              Scooties ready
            </span>
            <span
              data-design-text-token="headline-md"
              className="font-headline text-headline-md text-light-secondary tabular-nums"
            >
              {scootiesReady}
            </span>
          </div>
          <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-1">
            <span
              data-design-text-token="label-md"
              className="font-label text-label-md text-light-on-surface-variant"
            >
              Cars ready
            </span>
            <span
              data-design-text-token="headline-md"
              className="font-headline text-headline-md text-light-secondary tabular-nums"
            >
              {carsReady}
            </span>
          </div>
          <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-1">
            <span
              data-design-text-token="label-md"
              className="font-label text-label-md text-light-on-surface-variant"
            >
              Weekly payout
            </span>
            <span
              data-design-text-token="headline-md"
              className="font-headline text-headline-md text-light-on-surface tabular-nums"
            >
              ₹38,450
            </span>
          </div>
        </section>

        {/* Fleet Inventory Table */}
        <section
          id="fleet"
          className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-light-outline-variant flex items-center justify-between">
            <h2
              data-design-text-token="headline-sm"
              className="font-headline text-headline-sm text-light-on-surface"
            >
              Fleet &amp; daily rates
            </h2>
            <span
              id="checklist"
              data-design-text-token="body-sm"
              className="font-body text-body-sm text-light-on-surface-variant"
            >
              {fleet.length} vehicle models
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                  <th className="px-6 py-3 font-label text-label-md text-light-on-surface-variant">
                    Vehicle
                  </th>
                  <th className="px-6 py-3 font-label text-label-md text-light-on-surface-variant">
                    Type
                  </th>
                  <th className="px-6 py-3 font-label text-label-md text-light-on-surface-variant">
                    Units ready
                  </th>
                  <th className="px-6 py-3 font-label text-label-md text-light-on-surface-variant">
                    Daily rate
                  </th>
                  <th className="px-6 py-3 font-label text-label-md text-light-on-surface-variant">
                    Checklist
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {fleet.map((item) => (
                  <tr key={item.id}>
                    <td className="px-6 py-4 font-title text-title-md text-light-on-surface">
                      {item.vehicle}
                    </td>
                    <td className="px-6 py-4 font-body text-body-md text-light-on-surface-variant">
                      {item.typeLabel}
                    </td>
                    <td className="px-6 py-4 font-mono text-mono-sm text-light-on-surface tabular-nums">
                      {item.readyUnits} / {item.totalUnits}
                    </td>
                    <td className="px-6 py-4 font-mono text-mono-sm text-light-on-surface tabular-nums">
                      ₹{item.dailyRateInr.toLocaleString("en-IN")}
                    </td>
                    <td className="px-6 py-4">
                      <span className="rounded-full bg-light-secondary-container px-3 py-1 font-label text-label-md text-light-on-secondary-container">
                        {item.checklist}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Today's Pickups & Returns */}
        <section
          id="pickups"
          className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-4"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2
              data-design-text-token="headline-sm"
              className="font-headline text-headline-sm text-light-on-surface"
            >
              Today&apos;s pickups &amp; returns
            </h2>
            <span
              data-design-text-token="body-sm"
              className="font-body text-body-sm text-light-on-surface-variant"
            >
              DigiLocker KYC verified
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-4 flex items-center justify-between gap-3">
              <div>
                <span
                  data-design-text-token="label-md"
                  className="font-label text-label-md text-light-secondary"
                >
                  Pickup · 09:00 AM
                </span>
                <h3
                  data-design-text-token="title-md"
                  className="font-title text-title-md text-light-on-surface"
                >
                  Arjun Verma — Honda Activa 6G
                </h3>
                <p
                  data-design-text-token="body-sm"
                  className="font-body text-body-sm text-light-on-surface-variant"
                >
                  {pickupHandedOver
                    ? "Keys handed over · 2 days (₹998)"
                    : "DL Verified · 2 days (₹998)"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickupHandedOver((prev) => !prev)}
                className={`rounded-full px-4 py-2 font-label text-label-md shrink-0 cursor-pointer transition-colors ${
                  pickupHandedOver
                    ? "bg-light-secondary-container text-light-on-secondary-container"
                    : "bg-light-secondary text-light-on-secondary hover:opacity-90"
                }`}
              >
                {pickupHandedOver ? "Handed over" : "Hand over keys"}
              </button>
            </div>
            <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-4 flex items-center justify-between gap-3">
              <div>
                <span
                  data-design-text-token="label-md"
                  className="font-label text-label-md text-light-primary"
                >
                  Return · 06:00 PM
                </span>
                <h3
                  data-design-text-token="title-md"
                  className="font-title text-title-md text-light-on-surface"
                >
                  Sneha Patel — Compact Hill SUV
                </h3>
                <p
                  data-design-text-token="body-sm"
                  className="font-body text-body-sm text-light-on-surface-variant"
                >
                  {returnCompleted
                    ? "Fuel check passed · 3 days (₹5,550)"
                    : "Fuel check pending · 3 days (₹5,550)"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReturnCompleted((prev) => !prev)}
                className={`rounded-full px-4 py-2 font-label text-label-md shrink-0 cursor-pointer transition-colors ${
                  returnCompleted
                    ? "bg-light-secondary-container text-light-on-secondary-container"
                    : "bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container"
                }`}
              >
                {returnCompleted ? "Returned" : "Complete return"}
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Add Vehicle Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-vehicle-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2
                id="add-vehicle-title"
                className="font-headline text-headline-sm text-light-on-surface"
              >
                Add vehicle to fleet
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

            <form onSubmit={handleAddVehicle} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="veh-name"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Vehicle model
                </label>
                <input
                  id="veh-name"
                  type="text"
                  required
                  value={newVehicleName}
                  onChange={(e) => setNewVehicleName(e.target.value)}
                  placeholder="e.g., Suzuki Access 125"
                  className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-secondary"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="veh-cat"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    Category
                  </label>
                  <select
                    id="veh-cat"
                    value={newCategory}
                    onChange={(e) =>
                      setNewCategory(e.target.value as "scooty" | "car")
                    }
                    className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-2 font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-secondary"
                  >
                    <option value="scooty">Scooty</option>
                    <option value="car">Car</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="veh-units"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    Units
                  </label>
                  <input
                    id="veh-units"
                    type="number"
                    min={1}
                    max={50}
                    value={newUnits}
                    onChange={(e) => setNewUnits(Number(e.target.value))}
                    className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-mono-md text-light-on-surface focus:outline-none focus:border-light-secondary"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="veh-rate"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    Rate (₹)
                  </label>
                  <input
                    id="veh-rate"
                    type="number"
                    min={200}
                    value={newRate}
                    onChange={(e) => setNewRate(Number(e.target.value))}
                    className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-mono-md text-light-on-surface focus:outline-none focus:border-light-secondary"
                  />
                </div>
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
                  className="rounded-full bg-light-secondary px-5 py-2 font-label text-label-lg text-light-on-secondary hover:opacity-90 cursor-pointer"
                >
                  Save vehicle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
