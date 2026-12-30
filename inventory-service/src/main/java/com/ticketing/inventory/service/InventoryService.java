package com.ticketing.inventory.service;

import com.ticketing.inventory.entity.Event;
import com.ticketing.inventory.entity.Venue;
import com.ticketing.inventory.exception.CapacityConflictException;
import com.ticketing.inventory.exception.ErrorCode;
import com.ticketing.inventory.exception.ResourceNotFoundException;
import com.ticketing.inventory.repository.EventRepository;
import com.ticketing.inventory.repository.VenueRepository;
import com.ticketing.inventory.response.EventInventoryResponse;
import com.ticketing.inventory.response.VenueInventoryResponse;
import org.springframework.transaction.annotation.Transactional;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Slf4j
public class InventoryService {

    private final EventRepository eventRepository;
    private final VenueRepository venueRepository;

    @Autowired
    public InventoryService(final EventRepository eventRepository, final VenueRepository venueRepository) {
        this.eventRepository = eventRepository;
        this.venueRepository = venueRepository;
    }

    public List<EventInventoryResponse> getAllEvents() {
        final List<Event> events = eventRepository.findAll();

        return events.stream().map(InventoryService::toResponse).collect(Collectors.toList());
    }

    public VenueInventoryResponse getVenueInformation(final Long venueId) {
        final Venue venue = venueRepository.findById(venueId)
                .orElseThrow(() -> new ResourceNotFoundException(ErrorCode.VENUE_NOT_FOUND, "Venue not found: " + venueId));

        return VenueInventoryResponse.builder()
                .venueId(venue.getId())
                .venueName(venue.getName())
                .address(venue.getAddress())
                .city(venue.getCity())
                .country(venue.getCountry())
                .totalCapacity(venue.getTotalCapacity())
                .build();
    }

    public EventInventoryResponse getEventInventory(final Long eventId) {

        final Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException(ErrorCode.EVENT_NOT_FOUND, "Event not found: " + eventId));

        return toResponse(event);
    }

    private static EventInventoryResponse toResponse(final Event event) {
        return EventInventoryResponse.builder()
                .eventId(event.getId())
                .event(event.getName())
                .category(event.getCategory())
                .startsAt(event.getStartsAt())
                .capacity(event.getLeftCapacity())
                .venue(event.getVenue())
                .ticketPrice(event.getTicketPrice())
                .build();
    }

    @Transactional
    public void updateEventCapacity(final Long eventId, final Long totalCapacity) {
        final Long venueId = eventRepository.findVenueId(eventId)
                .orElseThrow(() -> new ResourceNotFoundException(ErrorCode.EVENT_NOT_FOUND, "Event not found: " + eventId));
        final Venue venue = venueForUpdate(venueId);
        if (totalCapacity > venue.getTotalCapacity()) {
            throw new CapacityConflictException("Event " + eventId + " can't have " + totalCapacity
                    + " tickets: its venue has " + venue.getTotalCapacity() + " seats");
        }
        if (eventRepository.setTotalCapacity(eventId, totalCapacity) == 0) {
            throw new CapacityConflictException(
                    "Event " + eventId + " has already sold more than " + totalCapacity + " tickets");
        }
        log.info("Set total capacity of event {} to {}", eventId, totalCapacity);
    }

    @Transactional
    public void updateVenueCapacity(final Long venueId, final Long venueCapacity) {
        final Venue venue = venueForUpdate(venueId);

        if (eventRepository.existsByVenue_IdAndTotalCapacityGreaterThan(venueId, venueCapacity)) {
            throw new CapacityConflictException(
                    "Venue " + venueId + " has an event with more than " + venueCapacity + " seats");
        }

        venue.setTotalCapacity(venueCapacity);
        venueRepository.save(venue);

        log.info("Updated capacity for venue id: {} to {}", venueId, venueCapacity);
    }

    private Venue venueForUpdate(final Long venueId) {
        return venueRepository.findByIdForUpdate(venueId)
                .orElseThrow(() -> new ResourceNotFoundException(ErrorCode.VENUE_NOT_FOUND, "Venue not found: " + venueId));
    }
}
