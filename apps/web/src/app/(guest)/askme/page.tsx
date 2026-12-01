"use client";

import React, { useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { formatPaiseToInr } from "@/lib/location-api";
import {
  AskMeChatResponseDto,
  GroundedCardDto,
  phase4Api,
} from "@/lib/phase4-api";

interface ChatMessage {
  role: "USER" | "ASSISTANT";
  text: string;
  cards?: GroundedCardDto[];
  clarifying?: string[];
}

const SUGGESTED_PROMPTS = [
  "Find a villa in Goa for 4 people",
  "Scooter rentals near Baga Beach",
  "Plan a 3-day trip to Jaipur",
  "Suggest stays in Manali",
];

export default function AskMePage() {
  const [input, setInput] = useState("");
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "ASSISTANT",
      text: "Namaste! I am Ask Me, TravelGo's grounded travel assistant. Ask me about verified stays, commercial scooty/car rentals, or curated places in Goa, Jaipur, Udaipur, or Manali.",
    },
  ]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "USER", text: trimmed }]);
    setLoading(true);
    try {
      const res: AskMeChatResponseDto = await phase4Api.chatAskMe(
        trimmed,
        sessionId
      );
      setSessionId(res.sessionId);
      setMessages((prev) => [
        ...prev,
        {
          role: "ASSISTANT",
          text: res.reply,
          cards: res.verifiedInventoryCards,
          clarifying: res.clarifyingQuestions,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  const latestCards =
    [...messages].reverse().find((m) => m.cards && m.cards.length > 0)?.cards ??
    [];

  return (
    <div className="min-h-screen bg-[#F7F4EF]">
      <SiteHeader activePillar="explore" />

      <main className="mx-auto max-w-[1280px] px-5 py-8 md:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge tone="terracotta">Grounded AI · Zero Google Places API</Badge>
            <h1 className="mt-2 font-serif text-3xl font-bold text-[#172B3A]">
              Ask Me — TravelGo Assistant
            </h1>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Left: Conversation */}
          <Card className="flex flex-col justify-between rounded-[24px] p-5">
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => void sendMessage(p)}
                    className="rounded-full border border-[#D7DDD9] bg-[#F7F4EF] px-3 py-1.5 text-xs font-semibold text-[#172B3A] hover:border-[#F36B45] cursor-pointer"
                  >
                    {p}
                  </button>
                ))}
              </div>

              <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={`rounded-[16px] p-4 text-sm ${
                      m.role === "USER"
                        ? "ml-auto max-w-[85%] bg-[#172B3A] text-white"
                        : "mr-auto max-w-[92%] bg-[#F7F4EF] text-[#172B3A]"
                    }`}
                  >
                    <p>{m.text}</p>
                    {m.clarifying && m.clarifying.length > 0 && (
                      <p className="mt-2 text-xs font-semibold text-[#C74723]">
                        {m.clarifying[0]}
                      </p>
                    )}
                  </div>
                ))}
                {loading && (
                  <p className="text-xs font-semibold text-[#5B6A74]">
                    Checking verified TravelGo inventory...
                  </p>
                )}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(input);
              }}
              className="mt-5 flex gap-2 border-t border-[#E5E9E8] pt-4"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about stays, scooties, or attractions..."
                className="flex-1 rounded-full border border-[#D7DDD9] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#172B3A]"
              />
              <Button type="submit" disabled={loading}>
                Ask
              </Button>
            </form>
          </Card>

          {/* Right: Grounded Verified Inventory Cards */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#172B3A]">
              Verified TravelGo Records ({latestCards.length})
            </h2>
            {latestCards.length === 0 ? (
              <Card className="p-6 text-xs text-[#5B6A74]">
                Ask a destination question to see verified stays, commercial rides, and curated attractions linked directly to TravelGo&apos;s database.
              </Card>
            ) : (
              latestCards.map((card) => (
                <Link key={card.id} href={card.canonicalPath}>
                  <Card className="mb-3 p-4 transition hover:ring-2 hover:ring-[#F36B45]">
                    <div className="flex items-center justify-between">
                      <Badge tone="success">{card.sourceKind}</Badge>
                      <span className="text-[11px] font-bold text-[#5B6A74]">
                        {card.cardType}
                      </span>
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-[#172B3A]">
                      {card.title}
                    </h3>
                    <p className="text-xs text-[#5B6A74]">{card.subtitle}</p>
                    {card.pricePaise !== null && (
                      <p className="mt-2 text-xs font-bold text-[#C74723] tabular-nums">
                        {formatPaiseToInr(card.pricePaise)}
                      </p>
                    )}
                  </Card>
                </Link>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
