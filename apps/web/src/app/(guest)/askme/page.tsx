"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { hopstayApi } from "@/lib/hopstay-api";

interface RecommendationCard {
  href: string;
  imageUrl: string;
  imageAlt: string;
  badge: string;
  badgeTone: "primary" | "secondary";
  title: string;
  meta: string;
  isMonoMeta?: boolean;
}

interface ConversationTurn {
  id: string;
  userPrompt: string;
  aiSummary: string;
  cards: RecommendationCard[];
}

const STARTER_PROMPTS = [
  {
    id: "goa-scooty",
    title: "2-day North Goa + scooty",
    subtitle: "Quiet villa, ₹499/day ride, brunch spots",
  },
  {
    id: "coorg-suv",
    title: "Coorg coffee estate + SUV",
    subtitle: "Hillside cabin with 5-seat car nearby",
  },
  {
    id: "manali-chalet",
    title: "Old Manali chalet + viewpoints",
    subtitle: "Cedar stay and early morning café trail",
  },
];

const INITIAL_CONVERSATION: ConversationTurn[] = [
  {
    id: "initial-goa",
    userPrompt:
      "Plan a 2-day North Goa weekend with a quiet villa, a scooty under ₹500/day nearby, and a great brunch spot.",
    aiSummary:
      "Assagao gives you peaceful lanes just 8 minutes from Vagator. Here is a stay, an independent scooty pickup 250m from the villa gate, and our editors' top brunch pick:",
    cards: [
      {
        href: "/stays/casa-mariposa-baga",
        imageUrl:
          "https://lh3.googleusercontent.com/aida/ALJJyrAV4ZBvwzsgupampeElnACHXP3mtGkdaWEYGv0y-EKLB26QnJb6p-kN3AqiYDUVOzoTnmQeJ8FECgZYXAxJ3upURynhFbB54ti5zY5QBD1AVISnTr3fEm63vPzBiNrdPmcnTJYyAIcG3zsuTizC6fSQR-TRqHcqEYlLP9IZflzQ8CWyMvQ5zV1A50B1mWcPmgAOVAeeXq-kkHQck8sqGRqnKqCVmVi1PLB-UwtVWhVtlHmUDaF4kNaG",
        imageAlt: "Laterite Garden Villa",
        badge: "Stay",
        badgeTone: "primary",
        title: "Laterite Garden Villa",
        meta: "₹4,200 / night",
        isMonoMeta: true,
      },
      {
        href: "/rides",
        imageUrl:
          "https://lh3.googleusercontent.com/aida/ALJJyrCHlTlao7U3oLOhnm3xJm6XJ-CWCahOnnsi6qbmv2Bu6MVVcXo0vh6DJW-R_SJ7oVjUB2zUqGVJkEkQtZfKzXFnuadWGGXIhqjpCxQf6NCo-mqsk7QXAINjtUz1y_WbrVHTkChBY4SigfxVDr2k4m4Qlxe4cwab_xP5FAREqPxdF1O1S0bz4Q6FM0pB2WugwAXI2BaeqoVuCRJNFPF7RyVwIWsOfry61fu0_J5wRg_PoaobL4mV5Q33_HYC-Pgk",
        imageAlt: "Honda Activa 6G",
        badge: "Scooty · 250m away",
        badgeTone: "secondary",
        title: "Honda Activa 6G",
        meta: "₹499 / day",
        isMonoMeta: true,
      },
      {
        href: "/destinations/baga-beach-goa",
        imageUrl:
          "https://lh3.googleusercontent.com/aida/ALJJyrANgCjAa47ZmhaB4aB7pHFPWqimIAAxpGK1rAL3jeaYz62lNHehngV-YRnbDmzojUhb2-N7qUurG3qk68qP9bwAcZWMP6_s4iaRtfiMl-JJYqg53hOinDDotPg7aqExYGW5NIHWly8j9pcmFSM7lFlet2OiA8BFCIZos3B71CeENzns97NyWYweWl3kYMdd00bo80m-sw2ePw_8OmEYBPdZmMoBBJDmkhtdkauyxZVSeW7zBTkvalVqOw",
        imageAlt: "Artjuna Garden Cafe",
        badge: "Editorial brunch",
        badgeTone: "primary",
        title: "Artjuna Garden Café",
        meta: "Anjuna · 4 min ride",
        isMonoMeta: false,
      },
    ],
  },
];

function buildFollowUpTurn(prompt: string, index: number): ConversationTurn {
  const lower = prompt.toLowerCase();
  if (lower.includes("coorg") || lower.includes("suv") || lower.includes("coffee")) {
    return {
      id: `turn-${index}`,
      userPrompt: prompt,
      aiSummary:
        "Madikeri coffee estates pair best with a high-clearance automatic SUV. Here is a curated hillside stay and nearby pickup hub with zero bundle markup:",
      cards: [
        {
          href: "/stays/casa-mariposa-baga",
          imageUrl:
            "https://lh3.googleusercontent.com/aida/ALJJyrAV4ZBvwzsgupampeElnACHXP3mtGkdaWEYGv0y-EKLB26QnJb6p-kN3AqiYDUVOzoTnmQeJ8FECgZYXAxJ3upURynhFbB54ti5zY5QBD1AVISnTr3fEm63vPzBiNrdPmcnTJYyAIcG3zsuTizC6fSQR-TRqHcqEYlLP9IZflzQ8CWyMvQ5zV1A50B1mWcPmgAOVAeeXq-kkHQck8sqGRqnKqCVmVi1PLB-UwtVWhVtlHmUDaF4kNaG",
          imageAlt: "Estate Hillside Cabin",
          badge: "Stay",
          badgeTone: "primary",
          title: "Coorg Mist Estate Cabin",
          meta: "₹5,400 / night",
          isMonoMeta: true,
        },
        {
          href: "/rides",
          imageUrl:
            "https://lh3.googleusercontent.com/aida/ALJJyrCS99gkNOhIXXQg1OUEFgJ5ESVeZRaR-3i2FXuZKx9QGlHtx7JSarmNorI1ovlaOrljWE4EAm7EgHfWs8B71ZeI8PqjKN7dlzvEjnwIh_uxeraYpF0a2vuaKZW1grMl6NtgZ3C9C9gb1TUjsUyz-jLVEnuD0KPmQTw1afWH1yzWAsk4LOE1YpULci-SFCZYlTyJWJ9QMPSOgOtdDQpvXg_l_WOxkE9jQQZofxexLOlKLm8I7N2IFmSw6g",
          imageAlt: "Compact Hill SUV",
          badge: "SUV · 600m away",
          badgeTone: "secondary",
          title: "Compact Hill SUV",
          meta: "₹1,850 / day",
          isMonoMeta: true,
        },
        {
          href: "/destinations/baga-beach-goa",
          imageUrl:
            "https://lh3.googleusercontent.com/aida/ALJJyrANgCjAa47ZmhaB4aB7pHFPWqimIAAxpGK1rAL3jeaYz62lNHehngV-YRnbDmzojUhb2-N7qUurG3qk68qP9bwAcZWMP6_s4iaRtfiMl-JJYqg53hOinDDotPg7aqExYGW5NIHWly8j9pcmFSM7lFlet2OiA8BFCIZos3B71CeENzns97NyWYweWl3kYMdd00bo80m-sw2ePw_8OmEYBPdZmMoBBJDmkhtdkauyxZVSeW7zBTkvalVqOw",
          imageAlt: "Raja's Seat Viewpoint",
          badge: "Morning trail",
          badgeTone: "primary",
          title: "Mandalpatti Ridge Trail",
          meta: "Madikeri · 18 min drive",
          isMonoMeta: false,
        },
      ],
    };
  }

  return {
    id: `turn-${index}`,
    userPrompt: prompt,
    aiSummary:
      "Added golden-hour sunset stops and nearby transport options around Assagao and Chapora Fort—still keeping your stay and ride booked separately with zero markup:",
    cards: [
      {
        href: "/destinations/baga-beach-goa",
        imageUrl:
          "https://lh3.googleusercontent.com/aida/ALJJyrANgCjAa47ZmhaB4aB7pHFPWqimIAAxpGK1rAL3jeaYz62lNHehngV-YRnbDmzojUhb2-N7qUurG3qk68qP9bwAcZWMP6_s4iaRtfiMl-JJYqg53hOinDDotPg7aqExYGW5NIHWly8j9pcmFSM7lFlet2OiA8BFCIZos3B71CeENzns97NyWYweWl3kYMdd00bo80m-sw2ePw_8OmEYBPdZmMoBBJDmkhtdkauyxZVSeW7zBTkvalVqOw",
        imageAlt: "Chapora Cliff Viewpoint",
        badge: "Sunset point",
        badgeTone: "primary",
        title: "Chapora Cliff & Vagator",
        meta: "Vagator · 8 min ride",
        isMonoMeta: false,
      },
      {
        href: "/rides",
        imageUrl:
          "https://lh3.googleusercontent.com/aida/ALJJyrCHlTlao7U3oLOhnm3xJm6XJ-CWCahOnnsi6qbmv2Bu6MVVcXo0vh6DJW-R_SJ7oVjUB2zUqGVJkEkQtZfKzXFnuadWGGXIhqjpCxQf6NCo-mqsk7QXAINjtUz1y_WbrVHTkChBY4SigfxVDr2k4m4Qlxe4cwab_xP5FAREqPxdF1O1S0bz4Q6FM0pB2WugwAXI2BaeqoVuCRJNFPF7RyVwIWsOfry61fu0_J5wRg_PoaobL4mV5Q33_HYC-Pgk",
        imageAlt: "Honda Activa 6G",
        badge: "Scooty · Instant pickup",
        badgeTone: "secondary",
        title: "Honda Activa 6G",
        meta: "₹499 / day",
        isMonoMeta: true,
      },
      {
        href: "/stays/casa-mariposa-baga",
        imageUrl:
          "https://lh3.googleusercontent.com/aida/ALJJyrAV4ZBvwzsgupampeElnACHXP3mtGkdaWEYGv0y-EKLB26QnJb6p-kN3AqiYDUVOzoTnmQeJ8FECgZYXAxJ3upURynhFbB54ti5zY5QBD1AVISnTr3fEm63vPzBiNrdPmcnTJYyAIcG3zsuTizC6fSQR-TRqHcqEYlLP9IZflzQ8CWyMvQ5zV1A50B1mWcPmgAOVAeeXq-kkHQck8sqGRqnKqCVmVi1PLB-UwtVWhVtlHmUDaF4kNaG",
        imageAlt: "Laterite Garden Villa",
        badge: "Stay",
        badgeTone: "primary",
        title: "Laterite Garden Villa",
        meta: "₹4,200 / night",
        isMonoMeta: true,
      },
    ],
  };
}

export default function AskMePage() {
  const [turns, setTurns] = useState<ConversationTurn[]>(INITIAL_CONVERSATION);
  const [promptInput, setPromptInput] = useState("");
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleStarterClick(title: string) {
    setPromptInput(title);
    inputRef.current?.focus();
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = promptInput.trim();
    if (!trimmed || sending) return;
    setPromptInput("");
    setSending(true);
    setErrorMsg(null);
    try {
      const res = await hopstayApi.chatAskMe(trimmed, sessionId);
      setSessionId(res.sessionId);
      const cards: RecommendationCard[] = res.verifiedInventoryCards.map((c) => ({
        href: c.canonicalPath || "/",
        imageUrl:
          c.cardType === "RIDE"
            ? "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=900&q=80"
            : c.cardType === "ATTRACTION"
            ? "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=900&q=80"
            : "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=900&q=80",
        imageAlt: c.title,
        badge: `${c.sourceKind === "VERIFIED_INVENTORY" ? "Verified" : "Catalog"} · ${c.cardType}`,
        badgeTone: c.cardType === "RIDE" ? "secondary" : "primary",
        title: c.title,
        meta:
          c.pricePaise !== null
            ? `₹${Math.round(c.pricePaise / 100).toLocaleString("en-IN")}`
            : c.subtitle,
        isMonoMeta: c.pricePaise !== null,
      }));
      setTurns((prev) => [
        ...prev,
        {
          id: `turn-${prev.length + 1}`,
          userPrompt: trimmed,
          aiSummary: res.reply,
          cards: cards.length > 0 ? cards : buildFollowUpTurn(trimmed, prev.length + 1).cards,
        },
      ]);
    } catch {
      setErrorMsg("Backend offline — showing grounded offline preview.");
      setTurns((prev) => [...prev, buildFollowUpTurn(trimmed, prev.length + 1)]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="min-h-screen w-full bg-light-surface text-light-on-surface font-body antialiased flex flex-col">
      {/* Web Header */}
      <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-8 py-4 flex items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-primary text-light-on-primary">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                explore
              </span>
            </span>
            <span className="font-headline text-headline-sm text-light-on-surface">Hopstay</span>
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
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface"
            >
              Trips
            </Link>
            <span className="inline-flex items-center gap-2 h-10 rounded-full bg-light-tertiary px-4 text-light-on-tertiary font-label text-label-lg">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                auto_awesome
              </span>
              <span>Ask Me</span>
            </span>
          </nav>
        </div>
      </header>

      {/* Two-Column AI Workspace */}
      <main className="max-w-7xl w-full mx-auto px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start flex-1">
        {/* Left Column: Saved Prompts & Quick Ideas */}
        <aside className="lg:col-span-4 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-5">
          <div className="flex items-center gap-2">
            <span
              className="material-symbols-outlined text-[20px] text-light-tertiary"
              aria-hidden="true"
            >
              auto_awesome
            </span>
            <h1 className="font-headline text-headline-sm text-light-on-surface">
              Trip ideas to ask
            </h1>
          </div>
          <div className="flex flex-col gap-2.5">
            {STARTER_PROMPTS.map((starter) => (
              <button
                key={starter.id}
                type="button"
                onClick={() => handleStarterClick(starter.title)}
                className="web-ai-starter text-left rounded bg-light-surface-container-low border border-light-outline-variant p-3.5 hover:border-light-tertiary cursor-pointer transition-colors duration-state-change"
              >
                <span className="block font-title text-title-md text-light-on-surface">
                  {starter.title}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {starter.subtitle}
                </span>
              </button>
            ))}
          </div>
        </aside>

        {/* Right Column: Active Conversation */}
        <section className="lg:col-span-8 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-6">
            {turns.map((turn) => (
              <div key={turn.id} className="flex flex-col gap-5">
                {/* User Prompt */}
                <div className="self-end max-w-xl rounded-lg bg-light-primary px-5 py-3.5 text-light-on-primary">
                  <p className="font-body text-body-md">{turn.userPrompt}</p>
                </div>

                {/* AI Response */}
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-2">
                    <span
                      className="material-symbols-outlined text-[20px] text-light-tertiary"
                      aria-hidden="true"
                    >
                      auto_awesome
                    </span>
                    <span className="font-title text-title-md text-light-tertiary">
                      Hopstay AI
                    </span>
                  </div>
                  <p className="font-body text-body-lg text-light-on-surface text-pretty max-w-prose">
                    {turn.aiSummary}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {turn.cards.map((card, cardIdx) => (
                      <Link
                        key={`${turn.id}-${cardIdx}`}
                        href={card.href}
                        className={`rounded-lg bg-light-surface-container-low border border-light-outline-variant overflow-hidden flex flex-col ${
                          card.badgeTone === "secondary"
                            ? "hover:border-light-secondary"
                            : "hover:border-light-primary"
                        }`}
                      >
                        <img
                          src={card.imageUrl}
                          alt={card.imageAlt}
                          className="aspect-[4/3] w-full object-cover"
                        />
                        <div className="p-3.5 flex flex-col gap-1">
                          <span
                            className={`font-label text-label-md ${
                              card.badgeTone === "secondary"
                                ? "text-light-secondary"
                                : "text-light-primary"
                            }`}
                          >
                            {card.badge}
                          </span>
                          <h3 className="font-title text-title-md text-light-on-surface">
                            {card.title}
                          </h3>
                          <span
                            className={
                              card.isMonoMeta
                                ? "font-mono text-mono-sm text-light-on-surface-variant tabular-nums"
                                : "font-body text-body-sm text-light-on-surface-variant"
                            }
                          >
                            {card.meta}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Prompt Input Bar */}
          <form
            id="web-ai-chat-form"
            onSubmit={handleSubmit}
            className="flex items-center rounded-full bg-light-surface-container-low border border-light-tertiary p-2 pl-5 gap-3 pt-2"
          >
            <input
              ref={inputRef}
              id="web-ai-chat-input"
              type="text"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              aria-label="Ask Hopstay AI"
              placeholder="Ask follow-up: Add sunset viewpoints or a compact SUV..."
              className="w-full bg-transparent border-none p-0 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:ring-0"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-light-tertiary px-5 py-2.5 text-light-on-tertiary font-label text-label-lg shrink-0 hover:bg-light-tertiary-container cursor-pointer transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                send
              </span>
              <span>Ask</span>
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
