package com.ticketing.gateway.config;

import org.springframework.cloud.gateway.server.mvc.handler.GatewayRouterFunctions;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.web.servlet.function.RouterFunction;
import org.springframework.web.servlet.function.ServerResponse;

import static org.springframework.web.servlet.function.RequestPredicates.path;

// Where the booking routes' circuit breaker forwards when booking-service is down. The forward keeps the
// original method, so it answers any method: a status read (GET) and a booking (POST) both get 503.
@Configuration
public class FallbackRouteConfig {

    @Bean
    public RouterFunction<ServerResponse> fallbackRoute() {
        return GatewayRouterFunctions.route("fallbackRoute")
                .route(path("/fallbackRoute"), request -> ServerResponse
                        .status(HttpStatus.SERVICE_UNAVAILABLE)
                        .body("Booking service is down"))
                .build();
    }
}