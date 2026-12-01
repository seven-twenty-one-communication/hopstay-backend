package com.travellgo.askme;

import com.travellgo.askme.AskMeDtos.AskMeChatRequest;
import com.travellgo.askme.AskMeDtos.AskMeChatResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/askme")
public class AskMeController {
    private final AskMeService askMeService;

    public AskMeController(AskMeService askMeService) {
        this.askMeService = askMeService;
    }

    @PostMapping("/chat")
    public AskMeChatResponse chat(@Valid @RequestBody AskMeChatRequest request) {
        return askMeService.chat(request);
    }
}
