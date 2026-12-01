package com.travellgo.vehicle;

import com.travellgo.auth.JwtAuthenticationFilter;
import com.travellgo.vehicle.VehicleDtos.VehicleEnquiryRequest;
import com.travellgo.vehicle.VehicleDtos.VehicleEnquiryResponse;
import com.travellgo.vehicle.VehicleDtos.VehicleSummary;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/rides")
public class VehicleController {
    private final VehicleService vehicleService;

    public VehicleController(VehicleService vehicleService) {
        this.vehicleService = vehicleService;
    }

    @GetMapping
    public List<VehicleSummary> listRides(
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String q) {
        return vehicleService.listVehicles(type, q);
    }

    @PostMapping("/{listingId}/enquire")
    @ResponseStatus(HttpStatus.CREATED)
    public VehicleEnquiryResponse enquire(
            @AuthenticationPrincipal JwtAuthenticationFilter.AuthenticatedUser user,
            @PathVariable UUID listingId,
            @Valid @RequestBody VehicleEnquiryRequest request) {
        return vehicleService.submitEnquiry(user.userId(), listingId, request);
    }
}
