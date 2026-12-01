package com.ticketing.order.client;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestTemplate;

@Service
public class InventoryServiceClient {

    private final RestClient restClient;

    public InventoryServiceClient(RestClient.Builder builder,
                                  @Value("${inventory.service.url}") String inventoryServiceUrl) {
        this.restClient = builder.baseUrl(inventoryServiceUrl).build();
    }

    public void updateInventory(final Long eventId, final Long ticketCount) {
        restClient.put()
                .uri("/event/{eventId}/capacity/{capacity}", eventId, ticketCount)
                .retrieve()
                .toBodilessEntity();
    }
}
