package com.ticketing.order.client;

import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class InventoryServiceClient {

    // Sends order-service's own token with every call, see InventoryClientConfig
    private final RestClient inventoryRestClient;

    public InventoryServiceClient(RestClient inventoryRestClient) {
        this.inventoryRestClient = inventoryRestClient;
    }

    public void updateInventory(final Long eventId, final Long ticketCount) {
        inventoryRestClient.put()
                .uri("/event/{eventId}/capacity/{capacity}", eventId, ticketCount)
                .retrieve()
                .toBodilessEntity();
    }
}
