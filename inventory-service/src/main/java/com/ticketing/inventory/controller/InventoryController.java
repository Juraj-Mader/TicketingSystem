package com.ticketing.inventory.controller;

import com.ticketing.inventory.request.CapacityRequest;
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

    // order-service gives back the tickets of a cancelled booking: 204, also when they were returned earlier
    @DeleteMapping("/inventory/event/{eventId}/reservations/{bookingId}")
    public ResponseEntity<Void> release(@PathVariable("eventId") Long eventId,
                                        @PathVariable("bookingId") String bookingId) {
        reservationService.release(eventId, bookingId);
        return ResponseEntity.noContent().build();
    }

    // Back office: sets how many tickets the event has in all. Sold tickets stay sold, so the tickets left
    // move by the same amount. Sending the same request again changes nothing.
    @PutMapping(path = "/inventory/event/{eventId}/capacity", consumes = "application/json")
    public ResponseEntity<Void> updateEventCapacity(@PathVariable("eventId") Long eventId,
                                                    @Valid @RequestBody CapacityRequest request) {
        inventoryService.updateEventCapacity(eventId, request.totalCapacity());
        return ResponseEntity.ok().build();
    }

    // Back office: sets how many seats the venue has in all
    @PutMapping(path = "/inventory/venue/{venueId}/capacity", consumes = "application/json")
    public ResponseEntity<Void> updateVenueCapacity(@PathVariable("venueId") Long venueId,
                                                    @Valid @RequestBody CapacityRequest request) {
        inventoryService.updateVenueCapacity(venueId, request.totalCapacity());
        return ResponseEntity.ok().build();
    }
}
