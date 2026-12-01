package com.travellgo.askme;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

public final class AskMeDtos {
    private AskMeDtos() {
    }

    public record AskMeChatRequest(
            UUID sessionId,
            @NotBlank @Size(max = 500) String message) {
    }

    public record GroundedCard(
            String cardType,
            String sourceKind,
            String id,
            String title,
            String subtitle,
            Long pricePaise,
            String canonicalPath) {
    }

    public record AskMeChatResponse(
            UUID sessionId,
            String reply,
            List<GroundedCard> verifiedInventoryCards,
            List<String> clarifyingQuestions,
            List<String> followUpPrompts) {
    }
}
