package com.ticketing.booking.service;

import com.ticketing.booking.client.InventoryServiceClient;
import com.ticketing.booking.entity.Customer;
import com.ticketing.booking.event.BookingEvent;
import com.ticketing.booking.exception.ErrorCode;
import com.ticketing.booking.exception.NotEnoughTicketsException;
import com.ticketing.booking.exception.ResourceNotFoundException;
import com.ticketing.booking.repository.CustomerRepository;
import com.ticketing.booking.request.BookingRequest;
import com.ticketing.booking.response.BookingResponse;
import com.ticketing.booking.response.EventInventoryResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

@Service
@Slf4j
public class BookingService {

    private final CustomerRepository customerRepository;
    private final InventoryServiceClient inventoryServiceClient;
    private final KafkaTemplate<String, Object> kafkaTemplate;

    @Autowired
    public BookingService(final CustomerRepository customerRepository,
                          final InventoryServiceClient inventoryServiceClient,
                          final KafkaTemplate<String, Object> kafkaTemplate) {
        this.customerRepository = customerRepository;
        this.inventoryServiceClient = inventoryServiceClient;
        this.kafkaTemplate = kafkaTemplate;
    }
    public BookingResponse createBooking(final String keycloakId, final BookingRequest request) {
        Customer customer = customerRepository.findByKeycloakId(keycloakId)
                .orElseThrow(() -> new ResourceNotFoundException(ErrorCode.CUSTOMER_NOT_FOUND, "No customer linked to account: " + keycloakId));

        final EventInventoryResponse inventoryResponse =
                inventoryServiceClient.getInventory(request.getEventId());
        log.info("Inventory Response: {}", inventoryResponse);
        if (inventoryResponse.getCapacity() < request.getTicketCount()) {
            throw new NotEnoughTicketsException(
                    "Not enough tickets for event " + request.getEventId()
                            + ": requested " + request.getTicketCount()
                            + ", available " + inventoryResponse.getCapacity());
        }

        final BookingEvent bookingEvent = createBookingEvent(request, customer, inventoryResponse);

        kafkaTemplate.send("booking-events", bookingEvent);
        log.info("booking sent to Kafka: {}", bookingEvent);

        return BookingResponse.builder()
                .userId(bookingEvent.getUserId())
                .eventId(bookingEvent.getEventId())
                .ticketCount(bookingEvent.getTicketCount())
                .totalPrice(bookingEvent.getTotalPrice())
                .build();
    }

    private BookingEvent createBookingEvent ( final BookingRequest request,
                                              final Customer customer,
                                              final EventInventoryResponse response){
        return BookingEvent.builder()
                .userId(customer.getId())
                .eventId(request.getEventId())
                .ticketCount(request.getTicketCount())
                .totalPrice(
                        response.getTicketPrice()
                                .multiply(BigDecimal.valueOf(request.getTicketCount()))
                )
                .build();
        }
}
