package com.ticketing.booking.client;

import com.ticketing.booking.exception.ErrorCode;
import com.ticketing.booking.exception.ResourceNotFoundException;
import com.ticketing.booking.response.EventInventoryResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

@Service
public class InventoryServiceClient {

    private final RestClient restClient;

    public InventoryServiceClient(RestClient.Builder builder,
                                  @Value("${inventory.service.url}") String inventoryServiceUrl) {
        this.restClient = builder.baseUrl(inventoryServiceUrl).build();
    }

    public EventInventoryResponse getInventory(final Long eventId) {
        try {
            return restClient.get()
                    .uri("/event/{eventId}", eventId)
                    .retrieve()
                    .body(EventInventoryResponse.class);
        } catch (HttpClientErrorException.NotFound ex) {
            throw new ResourceNotFoundException(ErrorCode.EVENT_NOT_FOUND, "Event not found: " + eventId);
        }
    }
}