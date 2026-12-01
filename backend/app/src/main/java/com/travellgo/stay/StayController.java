package com.travellgo.stay;

import com.travellgo.stay.StayDtos.StayDetail;
import com.travellgo.stay.StayDtos.StaySummary;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/stays")
public class StayController {
    private final StayService stayService;

    public StayController(StayService stayService) {
        this.stayService = stayService;
    }

    @GetMapping
    public List<StaySummary> listStays(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Integer guests) {
        return stayService.searchStays(q, category, guests);
    }

    @GetMapping("/{slug}")
    public StayDetail getStay(@PathVariable String slug) {
        return stayService.getStayBySlug(slug);
    }
}
