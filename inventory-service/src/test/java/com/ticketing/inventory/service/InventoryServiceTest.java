package com.ticketing.inventory.service;

import com.ticketing.inventory.entity.Event;
import com.ticketing.inventory.entity.EventCategory;
import com.ticketing.inventory.entity.Venue;
import com.ticketing.inventory.exception.CapacityConflictException;
import com.ticketing.inventory.exception.ErrorCode;
import com.ticketing.inventory.exception.ResourceNotFoundException;
import com.ticketing.inventory.repository.EventRepository;
import com.ticketing.inventory.repository.VenueRepository;
import com.ticketing.inventory.response.EventInventoryResponse;
import com.ticketing.inventory.response.VenueInventoryResponse;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import static org.mockito.ArgumentMatchers.any;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class InventoryServiceTest {

    @Mock
    private EventRepository eventRepository;

    @Mock
    private VenueRepository venueRepository;

    @InjectMocks
    private InventoryService inventoryService;

    // getEventInventory

    @Test
    void getEventInventory_mapsCategoryStartAndVenue() {
        when(eventRepository.findById(1L)).thenReturn(Optional.of(event(venue(), 21000L)));

        EventInventoryResponse response = inventoryService.getEventInventory(1L);

        assertThat(response.getCategory()).isEqualTo(EventCategory.CONCERT);
        assertThat(response.getStartsAt()).isEqualTo(LocalDateTime.of(2027, 6, 12, 19, 30));
        assertThat(response.getVenue().getCity()).isEqualTo("Bratislava");
        assertThat(response.getVenue().getCountry()).isEqualTo("SK");
    }

    @Test
    void getVenueInformation_includesAddressCityCountry() {
        when(venueRepository.findById(1L)).thenReturn(Optional.of(venue()));

        VenueInventoryResponse response = inventoryService.getVenueInformation(1L);

        assertThat(response.getVenueName()).isEqualTo("Tehelné pole");
        assertThat(response.getAddress()).isEqualTo("Viktora Tegelhoffa 4");
        assertThat(response.getCity()).isEqualTo("Bratislava");
        assertThat(response.getCountry()).isEqualTo("SK");
        assertThat(response.getTotalCapacity()).isEqualTo(22500L);
    }

    @Test
    void getEventInventory_eventExists_returnsResponse() {
        // given
        Venue venue = venue();
        Event event = event(venue, 21000L);
        when(eventRepository.findById(1L)).thenReturn(Optional.of(event));

        // when
        EventInventoryResponse response = inventoryService.getEventInventory(1L);

        // then
        assertThat(response.getEventId()).isEqualTo(1L);
        assertThat(response.getEvent()).isEqualTo("Northbound Echoes");
        assertThat(response.getCapacity()).isEqualTo(21000L);
        assertThat(response.getTicketPrice()).isEqualByComparingTo("99.99");
    }

    @Test
    void getEventInventory_eventMissing_throwsNotFound() {
        when(eventRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> inventoryService.getEventInventory(99L))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Event not found: 99")
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.EVENT_NOT_FOUND);
    }

    // updateEventCapacity

    @Test
    void updateEventCapacity_setsNewTotal() {
        when(eventRepository.findVenueId(1L)).thenReturn(Optional.of(1L));
        when(venueRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(venue()));
        when(eventRepository.setTotalCapacity(1L, 22500L)).thenReturn(1);

        inventoryService.updateEventCapacity(1L, 22500L);

        verify(eventRepository).setTotalCapacity(1L, 22500L);
    }

    @Test
    void updateEventCapacity_belowSoldTickets_throwsConflict() {
        when(eventRepository.findVenueId(1L)).thenReturn(Optional.of(1L));
        when(venueRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(venue()));
        when(eventRepository.setTotalCapacity(1L, 10L)).thenReturn(0);

        assertThatThrownBy(() -> inventoryService.updateEventCapacity(1L, 10L))
                .isInstanceOf(CapacityConflictException.class).hasMessageContaining("already sold");
    }

    @Test
    void updateEventCapacity_moreThanVenue_throwsConflict() {
        when(eventRepository.findVenueId(1L)).thenReturn(Optional.of(1L));
        when(venueRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(venue()));

        assertThatThrownBy(() -> inventoryService.updateEventCapacity(1L, 22501L))
                .isInstanceOf(CapacityConflictException.class).hasMessageContaining("22500 seats");

        verify(eventRepository, never()).setTotalCapacity(anyLong(), anyLong());
    }

    @Test
    void updateEventCapacity_eventMissing_throwsNotFound() {
        when(eventRepository.findVenueId(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> inventoryService.updateEventCapacity(99L, 1L))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.EVENT_NOT_FOUND);
    }

    // updateVenueCapacity

    @Test
    void updateVenueCapacity_valid_savesNewCapacity() {
        Venue venue = venue();
        when(venueRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(venue));
        when(eventRepository.existsByVenue_IdAndTotalCapacityGreaterThan(1L, 30000L)).thenReturn(false);

        inventoryService.updateVenueCapacity(1L, 30000L);

        assertThat(venue.getTotalCapacity()).isEqualTo(30000L);
        verify(venueRepository).save(venue);
    }

    @Test
    void updateVenueCapacity_smallerThanEvent_throwsConflict() {
        Venue venue = venue();
        when(venueRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(venue));
        when(eventRepository.existsByVenue_IdAndTotalCapacityGreaterThan(1L, 100L)).thenReturn(true);

        assertThatThrownBy(() -> inventoryService.updateVenueCapacity(1L, 100L))
                .isInstanceOf(CapacityConflictException.class);

        verify(venueRepository, never()).save(any());
    }

    @Test
    void updateVenueCapacity_venueMissing_throwsNotFound() {
        when(venueRepository.findByIdForUpdate(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> inventoryService.updateVenueCapacity(99L, 30000L))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.VENUE_NOT_FOUND);
    }

    private static Venue venue() {
        return Venue.builder().id(1L).name("Tehelné pole").address("Viktora Tegelhoffa 4")
                .city("Bratislava").country("SK").totalCapacity(22500L).build();
    }

    private static Event event(Venue venue, long leftCapacity) {
        return Event.builder().id(1L).name("Northbound Echoes").category(EventCategory.CONCERT)
                .startsAt(LocalDateTime.of(2027, 6, 12, 19, 30)).venue(venue)
                .totalCapacity(22000L).leftCapacity(leftCapacity).ticketPrice(new BigDecimal("99.99")).build();
    }
}
