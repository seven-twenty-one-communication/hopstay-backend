import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { colors, radii, spacing } from "@travellgo/design-tokens";
import { formatPaiseToInr } from "../api/location";
import { askMeMobileChat, MobileAskMeCard } from "../api/phase4";

interface ChatMsg {
  role: "USER" | "ASSISTANT";
  text: string;
  cards?: MobileAskMeCard[];
  clarifying?: string[];
}

const PROMPTS = [
  "Find a villa in Goa for 4 people",
  "Scooter rentals near Baga Beach",
  "Plan a 3-day trip to Jaipur",
];

export function AskMeScreen() {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: "ASSISTANT",
      text: "Namaste! Ask me for verified stays, commercial scooty/car rentals, or curated spots in Goa, Jaipur, Udaipur, or Manali.",
    },
  ]);

  async function handleSend(text: string) {
    const q = text.trim();
    if (!q || loading) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "USER", text: q }]);
    setLoading(true);
    try {
      const res = await askMeMobileChat(q);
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

  return (
    <View style={styles.root}>
      <View style={styles.headerCard}>
        <Text style={styles.badge}>GROUNDED AI · ZERO PLACES API</Text>
        <Text style={styles.title}>Ask Me Travel Assistant</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.promptRail}
      >
        {PROMPTS.map((p) => (
          <Pressable
            key={p}
            onPress={() => void handleSend(p)}
            style={styles.promptChip}
          >
            <Text style={styles.promptText}>{p}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.chatList}>
        {messages.map((m, idx) => (
          <View key={idx} style={styles.msgGroup}>
            <View
              style={[
                styles.bubble,
                m.role === "USER" ? styles.userBubble : styles.aiBubble,
              ]}
            >
              <Text
                style={m.role === "USER" ? styles.userText : styles.aiText}
              >
                {m.text}
              </Text>
              {m.clarifying && m.clarifying.length > 0 ? (
                <Text style={styles.clarify}>{m.clarifying[0]}</Text>
              ) : null}
            </View>

            {m.cards?.map((card) => (
              <View key={card.id} style={styles.verifiedCard}>
                <Text style={styles.verifiedTag}>
                  {card.sourceKind} · {card.cardType}
                </Text>
                <Text style={styles.verifiedTitle}>{card.title}</Text>
                <Text style={styles.verifiedSub}>{card.subtitle}</Text>
                {card.pricePaise !== null ? (
                  <Text style={styles.verifiedPrice}>
                    {formatPaiseToInr(card.pricePaise)}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        ))}
      </View>

      <View style={styles.inputBar}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Ask about stays or rides..."
          placeholderTextColor={colors.mutedText}
          style={styles.input}
        />
        <Pressable
          onPress={() => void handleSend(input)}
          disabled={loading}
          style={styles.sendBtn}
        >
          <Text style={styles.sendText}>{loading ? "..." : "Ask"}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.sm },
  headerCard: {
    backgroundColor: colors.ink,
    borderRadius: radii.card,
    padding: spacing.md,
  },
  badge: {
    color: colors.primarySoft,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
  },
  title: {
    marginTop: 4,
    color: colors.surface,
    fontSize: 18,
    fontWeight: "700",
  },
  promptRail: { gap: 8 },
  promptChip: {
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  promptText: { fontSize: 12, fontWeight: "600", color: colors.ink },
  chatList: { gap: 10 },
  msgGroup: { gap: 8 },
  bubble: { borderRadius: radii.card, padding: 12 },
  userBubble: {
    backgroundColor: colors.ink,
    alignSelf: "flex-end",
    maxWidth: "85%",
  },
  aiBubble: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignSelf: "flex-start",
    maxWidth: "92%",
  },
  userText: { color: colors.surface, fontSize: 13 },
  aiText: { color: colors.ink, fontSize: 13, lineHeight: 19 },
  clarify: {
    marginTop: 6,
    color: colors.primaryAccessible,
    fontSize: 12,
    fontWeight: "600",
  },
  verifiedCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 12,
  },
  verifiedTag: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.success,
  },
  verifiedTitle: {
    marginTop: 3,
    fontSize: 14,
    fontWeight: "700",
    color: colors.ink,
  },
  verifiedSub: { fontSize: 12, color: colors.mutedText, marginTop: 2 },
  verifiedPrice: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: "700",
    color: colors.primaryAccessible,
  },
  inputBar: { flexDirection: "row", gap: 8, marginTop: 6 },
  input: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    color: colors.ink,
  },
  sendBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingHorizontal: 18,
    justifyContent: "center",
  },
  sendText: { color: colors.surface, fontSize: 13, fontWeight: "700" },
});
