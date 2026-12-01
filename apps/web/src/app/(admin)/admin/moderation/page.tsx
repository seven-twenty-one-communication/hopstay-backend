"use client";

import React, { useState } from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { getStoredSession } from "@/lib/api";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1";

interface ModerationItem {
  id: string;
  kind: "PROPERTY" | "VEHICLE";
  title: string;
  subtitle: string;
  status: string;
}

export default function AdminModerationPage() {
  const [items, setItems] = useState<ModerationItem[]>([
    {
      id: "mod-prop-1",
      kind: "PROPERTY",
      title: "Pichola Heritage Suite",
      subtitle: "Udaipur, Rajasthan · Host Verification Pending",
      status: "UNDER_REVIEW",
    },
    {
      id: "mod-veh-1",
      kind: "VEHICLE",
      title: "Suzuki Access 125 (GA-03-T-9102)",
      subtitle: "Baga Main Stand, Goa · Commercial Yellow-Plate Check",
      status: "DRAFT",
    },
  ]);

  async function decide(item: ModerationItem, approve: boolean) {
    const session = getStoredSession();
    if (session?.accessToken) {
      try {
        const segment = item.kind === "PROPERTY" ? "properties" : "vehicles";
        await fetch(`${API_BASE}/admin/moderation/${segment}/${item.id}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.accessToken}`,
          },
          body: JSON.stringify({ approve }),
        });
      } catch {
        // Preview fallback
      }
    }
    setItems((prev) =>
      prev.map((i) =>
        i.id === item.id
          ? { ...i, status: approve ? "APPROVED" : "SUSPENDED" }
          : i
      )
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F4EF]">
      <SiteHeader />

      <main className="mx-auto max-w-[960px] px-5 py-8 md:px-8">
        <Badge tone="terracotta">Admin Operations Backoffice</Badge>
        <h1 className="mt-2 font-serif text-3xl font-bold text-[#172B3A]">
          Listing & Commercial Permit Moderation Queue
        </h1>
        <p className="mb-6 text-xs text-[#5B6A74]">
          Unapproved properties and commercial vehicles never appear in public guest search.
        </p>

        <div className="space-y-4">
          {items.map((item) => (
            <Card key={item.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <div className="flex items-center gap-2">
                  <Badge tone="neutral">{item.kind}</Badge>
                  <Badge
                    tone={
                      item.status === "APPROVED"
                        ? "success"
                        : item.status === "SUSPENDED"
                        ? "warning"
                        : "terracotta"
                    }
                  >
                    {item.status}
                  </Badge>
                </div>
                <h2 className="mt-2 text-base font-bold text-[#172B3A]">
                  {item.title}
                </h2>
                <p className="text-xs text-[#5B6A74]">{item.subtitle}</p>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="ink"
                  onClick={() => void decide(item, true)}
                  className="text-xs"
                >
                  Approve
                </Button>
                <Button
                  variant="outline"
                  onClick={() => void decide(item, false)}
                  className="text-xs"
                >
                  Reject
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
}
