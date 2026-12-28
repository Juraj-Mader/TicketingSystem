package com.ticketing.inventory.controller;

import com.ticketing.inventory.config.SecurityConfig;
import com.ticketing.inventory.security.KeycloakRoleConverter;
import com.ticketing.inventory.service.InventoryService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Who may do what in inventory: the catalogue is public, changes need the right role
@WebMvcTest(InventoryController.class)
@Import(SecurityConfig.class)
class InventorySecurityTest {

    private static final String EVENT_CAPACITY = "/api/v1/inventory/event/1/capacity/2";
    private static final String VENUE_CAPACITY = "/api/v1/inventory/venue/1/capacity/22500";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private InventoryService inventoryService;

    // Never really used: the fake tokens below skip decoding
    @MockitoBean
    private JwtDecoder jwtDecoder;

    @Test
    void anonymous_canReadCatalogue() throws Exception {
        mockMvc.perform(get("/api/v1/inventory/events")).andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/inventory/event/1")).andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/inventory/venue/1")).andExpect(status().isOk());
    }

    @Test
    void anonymous_cannotChangeCapacity() throws Exception {
        mockMvc.perform(put(EVENT_CAPACITY)).andExpect(status().isUnauthorized());
        mockMvc.perform(put(VENUE_CAPACITY)).andExpect(status().isUnauthorized());
    }

    @Test
    void service_canReserveEventTickets() throws Exception {
        mockMvc.perform(put(EVENT_CAPACITY).with(tokenWithRoles("service"))).andExpect(status().isOk());
    }

    @Test
    void user_cannotChangeCapacity() throws Exception {
        mockMvc.perform(put(EVENT_CAPACITY).with(tokenWithRoles("user"))).andExpect(status().isForbidden());
        mockMvc.perform(put(VENUE_CAPACITY).with(tokenWithRoles("user"))).andExpect(status().isForbidden());
    }

    @Test
    void admin_canChangeVenueCapacity() throws Exception {
        mockMvc.perform(put(VENUE_CAPACITY).with(tokenWithRoles("admin"))).andExpect(status().isOk());
    }

    @Test
    void service_cannotChangeVenueCapacity() throws Exception {
        mockMvc.perform(put(VENUE_CAPACITY).with(tokenWithRoles("service"))).andExpect(status().isForbidden());
    }

    @Test
    void otherMethods_areDenied() throws Exception {
        mockMvc.perform(delete("/api/v1/inventory/event/1").with(tokenWithRoles("admin", "service")))
                .andExpect(result -> assertThat(result.getResponse().getStatus()).isIn(401, 403));
    }

    // A fake token with Keycloak-style roles, read by the same converter as in production
    private static RequestPostProcessor tokenWithRoles(String... keycloakRoles) {
        return jwt()
                .jwt(token -> token.claim("realm_access", Map.of("roles", List.of(keycloakRoles))))
                .authorities(new KeycloakRoleConverter());
    }
}
