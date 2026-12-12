package com.travellgo.explore;

import com.travellgo.explore.ExploreService.CmsGuideItem;
import com.travellgo.explore.ExploreService.DiningItem;
import com.travellgo.explore.ExploreService.ExperienceItem;
import com.travellgo.explore.ExploreService.HandoverItem;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class ExploreController {
    private final ExploreService exploreService;

    public ExploreController(ExploreService exploreService) {
        this.exploreService = exploreService;
    }

    public record HandoverTransitionRequest(
            @NotBlank @Pattern(regexp = "READY_FOR_PICKUP|ACTIVE_RIDE|RETURNED") String status) {
    }

    @GetMapping("/explore/dining")
    public List<DiningItem> dining(@RequestParam(required = false) String city) {
        return exploreService.listDining(city);
    }

    @GetMapping("/explore/experiences")
    public List<ExperienceItem> experiences(@RequestParam(required = false) String city) {
        return exploreService.listExperiences(city);
    }

    @GetMapping("/admin/cms/guides")
    public List<CmsGuideItem> cmsGuides() {
        return exploreService.listCmsGuides();
    }

    @PostMapping("/admin/cms/guides/{id}/publish")
    public CmsGuideItem publishGuide(@PathVariable UUID id) {
        return exploreService.publishGuide(id);
    }

    @GetMapping("/vendor/handovers")
    public List<HandoverItem> handovers() {
        return exploreService.listHandovers();
    }

    @PostMapping("/vendor/handovers/{id}/transition")
    public HandoverItem transitionHandover(
            @PathVariable UUID id,
            @Valid @RequestBody HandoverTransitionRequest request) {
        return exploreService.transitionHandover(id, request.status());
    }
}
