package com.ticketing.gateway.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.server.mvc.handler.GatewayRouterFunctions;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.server.PathContainer;
import org.springframework.web.servlet.function.RequestPredicate;
import org.springframework.web.servlet.function.RouterFunction;
import org.springframework.web.servlet.function.ServerResponse;

import java.time.Duration;

import static com.ticketing.gateway.config.RateLimits.limit;
import static com.ticketing.gateway.config.RateLimits.perClientIp;
import static org.springframework.cloud.gateway.server.mvc.filter.BeforeFilterFunctions.uri;
import static org.springframework.cloud.gateway.server.mvc.handler.HandlerFunctions.http;
import static org.springframework.web.servlet.function.RequestPredicates.GET;
import static org.springframework.web.servlet.function.RequestPredicates.PUT;

// Inventory: the public catalogue (GET, limited per client IP) and the admin capacity changes (PUT).
// Reservations are internal (order-service → inventory directly) and are never forwarded.
@Configuration
public class InventoryRouteConfig {

    private static final String PATH = "/api/v1/inventory/**";

    @Value("${INVENTORY_SERVICE_URL:http://localhost:8080}")
    private String inventoryServiceUrl;

    @Value("${ticketing.rate-limit.catalogue.capacity}")
    private long catalogueCapacity;

    @Value("${ticketing.rate-limit.catalogue.period}")
    private Duration cataloguePeriod;

    @Value("${ticketing.rate-limit.catalogue.trust-forwarded-for}")
    private boolean trustForwardedFor;

    @Bean
    public RouterFunction<ServerResponse> inventoryCatalogueRoute() {
        return GatewayRouterFunctions.route("inventory-catalogue")
                .route(GET(PATH).and(notReservations()), http())
                .before(uri(inventoryServiceUrl))
                .filter(limit("Catalogue", catalogueCapacity, cataloguePeriod,
                        perClientIp("catalogue", trustForwardedFor)))
                .build();
    }

    @Bean
    public RouterFunction<ServerResponse> inventoryAdminRoute() {
        return GatewayRouterFunctions.route("inventory-admin")
                .route(PUT(PATH).and(notReservations()), http())
                .before(uri(inventoryServiceUrl))
                .build();
    }

    // True unless a path segment is "reservations" (compares decoded segments, without ;parameters)
    static RequestPredicate notReservations() {
        return request -> request.requestPath().pathWithinApplication().elements().stream()
                .filter(PathContainer.PathSegment.class::isInstance)
                .map(segment -> ((PathContainer.PathSegment) segment).valueToMatch())
                .noneMatch("reservations"::equals);
    }
}
