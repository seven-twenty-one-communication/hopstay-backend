import { apiRequest } from "./client";

export interface MobileAskMeCard {
  id: string;
  cardType: string;
  sourceKind: string;
  title: string;
  subtitle: string;
  pricePaise: number | null;
  canonicalPath: string;
}

export interface MobileAskMeReply {
  sessionId: string;
  reply: string;
  verifiedInventoryCards: MobileAskMeCard[];
  clarifyingQuestions: string[];
  followUpPrompts: string[];
}

export async function askMeMobileChat(
  message: string,
  sessionId?: string | null
): Promise<MobileAskMeReply> {
  const q = message.trim();
  if (!q) throw new Error("Enter a trip question.");
  return apiRequest("/askme/chat", {
    method: "POST",
    body: JSON.stringify({ message: q, sessionId: sessionId ?? null }),
  });
}
