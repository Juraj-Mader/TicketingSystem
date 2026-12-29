package com.ticketing.inventory.controller;

import com.ticketing.inventory.request.ReservationRequest;
import com.ticketing.inventory.response.EventInventoryResponse;
import com.ticketing.inventory.response.ReservationResponse;
import com.ticketing.inventory.response.VenueInventoryResponse;
import com.ticketing.inventory.service.InventoryService;
import com.ticketing.inventory.service.ReservationService;
import com.ticketing.inventory.service.ReservationService.ReservationResult;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
public class InventoryController {


    private final InventoryService inventoryService;
    private final ReservationService reservationService;

    @Autowired
    public InventoryController(InventoryService inventoryService, ReservationService reservationService) {
        this.inventoryService = inventoryService;
        this.reservationService = reservationService;
    }

    @GetMapping("/inventory/events")
    public List<EventInventoryResponse> inventoryGetAllEvents() {
        return inventoryService.getAllEvents();
    }

    @GetMapping("/inventory/venue/{venueId}")
    public VenueInventoryResponse inventoryByVenueId(@PathVariable("venueId") Long venueId){
        return inventoryService.getVenueInformation(venueId);
    }

    @GetMapping("/inventory/event/{eventId}")
    public EventInventoryResponse inventoryForEvent(@PathVariable("eventId") Long eventId) {
        return inventoryService.getEventInventory(eventId);
    }

    // order-service reserves tickets for one booking: 201 when taken now, 200 when this booking already had them
    @PostMapping(path = "/inventory/event/{eventId}/reservations", consumes = "application/json", produces = "application/json")
    public ResponseEntity<ReservationResponse> reserve(@PathVariable("eventId") Long eventId,
                                                       @Valid @RequestBody ReservationRequest request) {
        ReservationResult result = reservationService.reserve(eventId, request.bookingId(), request.tickets());
        return ResponseEntity.status(result.created() ? HttpStatus.CREATED : HttpStatus.OK).body(result.reservation());
    }

    // Back office: takes tickets off an event without a booking (order-service uses reservations)
    @PutMapping("/inventory/event/{eventId}/capacity/{capacity}")
    public ResponseEntity<Void> updateEventCapacity(@PathVariable("eventId") Long eventId,
                                                    @PathVariable("capacity") Long ticketsBooked) {
        inventoryService.updateEventCapacity(eventId, ticketsBooked);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/inventory/venue/{venueId}/capacity/{capacity}")
    public ResponseEntity<Void> updateVenueCapacity(@PathVariable("venueId") Long venueId,
                                                    @PathVariable("capacity") Long venueCapacity) {
        inventoryService.updateVenueCapacity(venueId, venueCapacity);
        return ResponseEntity.ok().build();
    }
}
