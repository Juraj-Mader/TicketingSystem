package com.ticketing.order.client;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

@Slf4j
@Service
public class InventoryServiceClient {

    // Sends order-service's own token with every call, see InventoryClientConfig
    private final RestClient inventoryRestClient;

    public InventoryServiceClient(RestClient inventoryRestClient) {
        this.inventoryRestClient = inventoryRestClient;
    }

    record ReservationRequest(String bookingId, Long tickets) {
    }

    // Idempotent too: tickets that were already given back stay given back. Anything but a 2xx is thrown,
    // and OrderErrorHandlerConfig decides whether Kafka retries it.
    public void release(final Long eventId, final String bookingId) {
        inventoryRestClient.delete()
                .uri("/event/{eventId}/reservations/{bookingId}", eventId, bookingId)
                .retrieve()
                .toBodilessEntity();
    }

    // Idempotent on inventory's side: asking again for the same booking never takes tickets twice
    public ReservationOutcome reserve(final Long eventId, final String bookingId, final Long tickets) {
        try {
            inventoryRestClient.post()
                    .uri("/event/{eventId}/reservations", eventId)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(new ReservationRequest(bookingId, tickets))
                    .retrieve()
                    .toBodilessEntity();   // 201 reserved now, 200 reserved earlier
            return ReservationOutcome.RESERVED;
        } catch (HttpClientErrorException ex) {
            if (ex.getStatusCode().isSameCodeAs(HttpStatus.CONFLICT)) {
                return ReservationOutcome.SOLD_OUT;
            }
            if (ex.getStatusCode().isSameCodeAs(HttpStatus.NOT_FOUND)) {
                return ReservationOutcome.EVENT_NOT_FOUND;
            }
            if (ex.getStatusCode().isSameCodeAs(HttpStatus.BAD_REQUEST)) {
                return ReservationOutcome.INVALID_REQUEST;
            }
            if (ex.getStatusCode().isSameCodeAs(HttpStatus.UNAUTHORIZED)
                    || ex.getStatusCode().isSameCodeAs(HttpStatus.FORBIDDEN)) {
                // Our own token was refused (setup problem, not an answer about the booking)
                log.error("Inventory refused order-service's token ({}): check the order-service client in Keycloak",
                        ex.getStatusCode());
            }
            throw ex;
        }
    }
}
