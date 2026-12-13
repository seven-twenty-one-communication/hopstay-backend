import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { askMeMobileChat, MobileAskMeCard } from "../api/phase4";
import { formatPaiseToInr } from "../api/location";
import { StitchReferenceImage } from "../components/StitchReferenceImage";
import { stitchColors, stitchRadii, stitchTypography } from "../theme/stitch";
import { useAppNavigation } from "./TabsShell";

type Message =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "assistant"; text: string; cards: MobileAskMeCard[]; questions: string[] };

const promptSuggestions = [
  "Help me plan a weekend trip",
  "Find stays listed on Hopstay",
  "What can I explore nearby?",
];

export function AskMeScreen() {
  const { navigate } = useAppNavigation();
  const [inputText, setInputText] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nextId = useRef(0);

  async function requestReply(text: string) {
    setError(null);
    setSending(true);
    try {
      const reply = await askMeMobileChat(text, sessionId);
      setSessionId(reply.sessionId);
      setMessages((current) => [
        ...current,
        {
          id: nextId.current++,
          role: "assistant",
          text: reply.reply,
          cards: reply.verifiedInventoryCards,
          questions: [...reply.clarifyingQuestions, ...reply.followUpPrompts],
        },
      ]);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Ask Me couldn’t respond. Try again.");
    } finally {
      setSending(false);
    }
  }

  async function sendMessage(messageText: string) {
    const text = messageText.trim();
    if (!text || sending) return;
    setInputText("");
    setMessages((current) => [...current, { id: nextId.current++, role: "user", text }]);
    await requestReply(text);
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={styles.header}>
        <View style={styles.iconButton}>
          <MaterialIcons name="auto-awesome" size={20} color={stitchColors.primaryAccessible} />
        </View>
        <View style={styles.headerTitle}>
          <MaterialIcons name="auto-awesome" size={19} color={stitchColors.primaryAccessible} />
          <Text style={styles.title}>Ask Me</Text>
        </View>
        <Pressable
          style={styles.iconButton}
          onPress={() => {
            setMessages([]);
            setSessionId(null);
            setError(null);
            setInputText("");
          }}
          accessibilityRole="button"
          accessibilityLabel="Start a new chat"
        >
          <MaterialIcons name="add" size={22} color={stitchColors.onSurfaceVariant} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.notice}>
          <MaterialIcons name="info-outline" size={18} color={stitchColors.onSecondaryContainer} />
          <Text style={styles.noticeText}>
            Hopstay listings are shown only when verified inventory is returned. General itinerary ideas are not booking availability.
          </Text>
        </View>

        {messages.length === 0 ? (
          <View style={styles.welcome}>
            <View style={styles.welcomeIcon}>
              <MaterialIcons name="auto-awesome" size={26} color={stitchColors.primaryAccessible} />
            </View>
            <Text style={styles.welcomeTitle}>Where would you like to go?</Text>
            <Text style={styles.bodyText}>Ask for trip ideas or Hopstay stays and rentals.</Text>
            <View style={styles.promptList}>
              {promptSuggestions.map((prompt) => (
                <Pressable
                  key={prompt}
                  style={styles.promptChip}
                  onPress={() => void sendMessage(prompt)}
                  accessibilityRole="button"
                  accessibilityLabel={`Ask: ${prompt}`}
                >
                  <Text style={styles.promptText}>{prompt}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {messages.map((message) =>
          message.role === "user" ? (
            <View key={message.id} style={styles.userBubble}>
              <Text style={styles.userText}>{message.text}</Text>
            </View>
          ) : (
            <View key={message.id} style={styles.replyCard}>
              <View style={styles.replyHeading}>
                <MaterialIcons name="auto-awesome" size={17} color={stitchColors.primaryAccessible} />
                <Text style={styles.replyLabel}>Ask Hopstay AI</Text>
              </View>
              <Text style={styles.replyText}>{message.text}</Text>
              {message.cards.map((card) => (
                <InventoryCard
                  key={`${message.id}-${card.id}`}
                  card={card}
                  onPress={() => {
                    if (card.canonicalPath.startsWith("/stays/")) {
                      const slug = card.canonicalPath.split("/").filter(Boolean).pop();
                      if (slug) navigate("StayDetail", { slug });
                    }
                  }}
                />
              ))}
              {message.questions.map((question, index) => (
                <Pressable
                  key={`${message.id}-prompt-${index}`}
                  style={styles.followUp}
                  onPress={() => setInputText(question)}
                >
                  <Text style={styles.promptText}>{question}</Text>
                </Pressable>
              ))}
            </View>
          )
        )}

        {sending ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={stitchColors.primary} />
            <Text style={styles.bodyText}>Checking with Hopstay...</Text>
          </View>
        ) : null}
        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable
              onPress={() => {
                const lastUser = [...messages].reverse().find((message) => message.role === "user");
                if (lastUser && !sending) void requestReply(lastUser.text);
              }}
              disabled={sending}
              style={styles.retryButton}
              accessibilityRole="button"
            >
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.bottomBar}>
        <TextInput
          style={styles.input}
          placeholder="Ask about your trip..."
          placeholderTextColor={stitchColors.onSurfaceVariant}
          value={inputText}
          onChangeText={setInputText}
          maxLength={400}
          onSubmitEditing={() => void sendMessage(inputText)}
          returnKeyType="send"
          accessibilityLabel="Ask a question about your trip"
        />
        <Pressable
          style={[styles.sendButton, (!inputText.trim() || sending) && styles.sendDisabled]}
          onPress={() => void sendMessage(inputText)}
          disabled={!inputText.trim() || sending}
          accessibilityRole="button"
          accessibilityLabel="Send question"
          accessibilityState={{ disabled: !inputText.trim() || sending, busy: sending }}
        >
          {sending ? (
            <ActivityIndicator size="small" color={stitchColors.onPrimary} />
          ) : (
            <MaterialIcons name="send" size={19} color={stitchColors.onPrimary} />
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function InventoryCard({ card, onPress }: { card: MobileAskMeCard; onPress: () => void }) {
  const isStay = card.cardType.toUpperCase().includes("STAY");
  return (
    <Pressable
      style={styles.inventoryCard}
      onPress={onPress}
      disabled={!card.canonicalPath.startsWith("/stays/")}
      accessibilityRole="button"
      accessibilityLabel={`${card.title}, verified Hopstay ${isStay ? "stay" : "listing"}`}
    >
      <StitchReferenceImage
        kind={isStay ? "villa" : "scooter"}
        style={styles.inventoryImage}
        illustrative
      />
      <View style={styles.inventoryCopy}>
        <Text style={styles.inventoryTitle}>{card.title}</Text>
        <Text style={styles.bodyText}>{card.subtitle}</Text>
        {card.pricePaise !== null ? (
          <Text style={styles.price}>{formatPaiseToInr(card.pricePaise)}</Text>
        ) : null}
        <Text style={styles.verifiedLabel}>Hopstay inventory</Text>
      </View>
      {card.canonicalPath.startsWith("/stays/") ? (
        <MaterialIcons name="chevron-right" size={21} color={stitchColors.onSurfaceVariant} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: stitchColors.surface },
  header: { minHeight: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: stitchColors.outlineVariant, backgroundColor: stitchColors.surfaceContainerLowest },
  iconButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  headerTitle: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { ...stitchTypography.titleMd, color: stitchColors.onSurface },
  content: { flexGrow: 1, padding: 16, gap: 16, paddingBottom: 24 },
  notice: { flexDirection: "row", gap: 8, padding: 12, borderRadius: stitchRadii.default, backgroundColor: stitchColors.secondaryContainer },
  noticeText: { flex: 1, ...stitchTypography.bodySm, color: stitchColors.onSecondaryContainer },
  welcome: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingVertical: 36 },
  welcomeIcon: { width: 56, height: 56, alignItems: "center", justifyContent: "center", borderRadius: 28, backgroundColor: stitchColors.surfaceContainer },
  welcomeTitle: { ...stitchTypography.headlineSm, color: stitchColors.onSurface, textAlign: "center" },
  bodyText: { ...stitchTypography.bodySm, color: stitchColors.onSurfaceVariant },
  promptList: { gap: 8, alignSelf: "stretch", marginTop: 10 },
  promptChip: { minHeight: 44, justifyContent: "center", paddingHorizontal: 14, borderRadius: stitchRadii.full, borderWidth: 1, borderColor: stitchColors.outlineVariant, backgroundColor: stitchColors.surfaceContainerLowest },
  promptText: { ...stitchTypography.labelMd, color: stitchColors.onSurface },
  userBubble: { alignSelf: "flex-end", maxWidth: "88%", paddingHorizontal: 15, paddingVertical: 11, borderRadius: stitchRadii.default, backgroundColor: stitchColors.primary },
  userText: { ...stitchTypography.bodyMd, color: stitchColors.onPrimary },
  replyCard: { gap: 12, padding: 15, borderRadius: stitchRadii.md, borderWidth: 1, borderColor: stitchColors.outlineVariant, backgroundColor: stitchColors.surfaceContainerLowest },
  replyHeading: { flexDirection: "row", alignItems: "center", gap: 7 },
  replyLabel: { ...stitchTypography.labelMd, color: stitchColors.onSurface },
  replyText: { ...stitchTypography.bodyMd, color: stitchColors.onSurface },
  inventoryCard: { flexDirection: "row", alignItems: "center", gap: 10, padding: 10, borderWidth: 1, borderColor: stitchColors.outlineVariant, borderRadius: stitchRadii.default, backgroundColor: stitchColors.surfaceContainerLow },
  inventoryIcon: { width: 46, height: 46, alignItems: "center", justifyContent: "center", borderRadius: stitchRadii.sm, backgroundColor: stitchColors.surfaceContainer },
  inventoryImage: { width: 76, height: 64, borderRadius: stitchRadii.sm },
  inventoryCopy: { flex: 1, gap: 3 },
  inventoryTitle: { ...stitchTypography.titleMd, color: stitchColors.onSurface },
  price: { ...stitchTypography.monoSm, color: stitchColors.onSurface },
  verifiedLabel: { ...stitchTypography.labelSm, color: stitchColors.primaryAccessible },
  followUp: { minHeight: 44, justifyContent: "center", paddingHorizontal: 12, borderRadius: stitchRadii.default, backgroundColor: stitchColors.surfaceContainer },
  loadingRow: { flexDirection: "row", alignItems: "center", gap: 8, padding: 8 },
  errorCard: { gap: 10, padding: 12, borderRadius: stitchRadii.default, backgroundColor: stitchColors.errorContainer },
  errorText: { ...stitchTypography.bodySm, color: stitchColors.error },
  retryButton: { minHeight: 44, alignSelf: "flex-start", justifyContent: "center", paddingHorizontal: 14 },
  retryText: { ...stitchTypography.labelMd, color: stitchColors.primaryAccessible },
  bottomBar: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderTopWidth: 1, borderTopColor: stitchColors.outlineVariant, backgroundColor: stitchColors.surfaceContainerLowest },
  input: { flex: 1, minHeight: 46, paddingHorizontal: 15, borderRadius: stitchRadii.full, borderWidth: 1, borderColor: stitchColors.outlineVariant, color: stitchColors.onSurface, fontFamily: "HankenGrotesk-Regular", fontSize: 16 },
  sendButton: { width: 46, height: 46, alignItems: "center", justifyContent: "center", borderRadius: 23, backgroundColor: stitchColors.primary },
  sendDisabled: { opacity: 0.55 },
});
