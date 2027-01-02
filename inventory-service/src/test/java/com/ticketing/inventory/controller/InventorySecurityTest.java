package com.ticketing.inventory.controller;

import com.ticketing.inventory.config.SecurityConfig;
import com.ticketing.inventory.security.KeycloakRoleConverter;
import com.ticketing.inventory.service.InventoryService;
import com.ticketing.inventory.service.ReservationService;
import com.ticketing.inventory.response.ReservationResponse;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.RequestDispatcher;
import java.time.Instant;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Who may do what in inventory: the catalogue is public, changes need the right role
@WebMvcTest(InventoryController.class)
@Import(SecurityConfig.class)
class InventorySecurityTest {

    private static final String EVENT_CAPACITY = "/api/v1/inventory/event/1/capacity";
    private static final String VENUE_CAPACITY = "/api/v1/inventory/venue/1/capacity";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private InventoryService inventoryService;

    @MockitoBean
    private ReservationService reservationService;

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
        mockMvc.perform(setCapacity(EVENT_CAPACITY)).andExpect(status().isUnauthorized());
        mockMvc.perform(setCapacity(VENUE_CAPACITY)).andExpect(status().isUnauthorized());
    }

    // Only order-service (role "service") reserves tickets; the gateway never forwards this path
    @Test
    void service_canReserve() throws Exception {
        when(reservationService.reserve(anyLong(), anyString(), anyLong())).thenReturn(new ReservationService.ReservationResult(
                new ReservationResponse("0b6f6f62-4f7e-4c3a-9d0e-3c5b9a1d2e11", 1L, 1L, Instant.now()), true));
        mockMvc.perform(reserve().with(tokenWithRoles("service")))
                .andExpect(result -> assertThat(result.getResponse().getStatus()).isNotIn(401, 403));
    }

    @Test
    void admin_andUser_cannotReserve() throws Exception {
        mockMvc.perform(reserve().with(tokenWithRoles("admin"))).andExpect(status().isForbidden());
        mockMvc.perform(reserve().with(tokenWithRoles("user"))).andExpect(status().isForbidden());
    }

    @Test
    void anonymous_cannotReserve() throws Exception {
        mockMvc.perform(reserve()).andExpect(status().isUnauthorized());
    }

    // Giving tickets back is just as internal as taking them
    @Test
    void onlyService_canRelease() throws Exception {
        String reservation = "/api/v1/inventory/event/1/reservations/0b6f6f62-4f7e-4c3a-9d0e-3c5b9a1d2e11";
        mockMvc.perform(delete(reservation)).andExpect(status().isUnauthorized());
        mockMvc.perform(delete(reservation).with(tokenWithRoles("user"))).andExpect(status().isForbidden());
        mockMvc.perform(delete(reservation).with(tokenWithRoles("admin"))).andExpect(status().isForbidden());
        mockMvc.perform(delete(reservation).with(tokenWithRoles("service"))).andExpect(status().isNoContent());
    }

    // Capacity changes are back-office only now that order-service reserves instead
    @Test
    void service_cannotChangeCapacityAnymore() throws Exception {
        mockMvc.perform(setCapacity(EVENT_CAPACITY).with(tokenWithRoles("service"))).andExpect(status().isForbidden());
    }

    @Test
    void admin_canChangeEventCapacity() throws Exception {
        mockMvc.perform(setCapacity(EVENT_CAPACITY).with(tokenWithRoles("admin"))).andExpect(status().isOk());
    }

    @Test
    void user_cannotChangeCapacity() throws Exception {
        mockMvc.perform(setCapacity(EVENT_CAPACITY).with(tokenWithRoles("user"))).andExpect(status().isForbidden());
        mockMvc.perform(setCapacity(VENUE_CAPACITY).with(tokenWithRoles("user"))).andExpect(status().isForbidden());
    }

    @Test
    void admin_canChangeVenueCapacity() throws Exception {
        mockMvc.perform(setCapacity(VENUE_CAPACITY).with(tokenWithRoles("admin"))).andExpect(status().isOk());
    }

    @Test
    void service_cannotChangeVenueCapacity() throws Exception {
        mockMvc.perform(setCapacity(VENUE_CAPACITY).with(tokenWithRoles("service"))).andExpect(status().isForbidden());
    }

    @Test
    void otherMethods_areDenied() throws Exception {
        mockMvc.perform(delete("/api/v1/inventory/event/1").with(tokenWithRoles("admin", "service")))
                .andExpect(result -> assertThat(result.getResponse().getStatus()).isIn(401, 403));
    }

    // An unexpected failure is answered through /error, an internal forward. Blocking it would turn every
    // 500 into a 401, which looks like a login problem
    @Test
    void unexpectedError_keepsItsStatus() throws Exception {
        mockMvc.perform(get("/error").with(request -> {
                    request.setDispatcherType(DispatcherType.ERROR);
                    request.setAttribute(RequestDispatcher.ERROR_STATUS_CODE, 500);
                    return request;
                }))
                .andExpect(status().isInternalServerError());
    }

    // Calling the error page directly is still blocked
    @Test
    void errorPage_isNotPublic() throws Exception {
        mockMvc.perform(get("/error")).andExpect(status().isUnauthorized());
    }

    // The old form, where the number in the path was subtracted, must not be taken for the new one
    @Test
    void capacityInThePath_isDenied() throws Exception {
        mockMvc.perform(setCapacity(EVENT_CAPACITY + "/2").with(tokenWithRoles("admin"))).andExpect(status().isForbidden());
    }

    @Test
    void capacity_mustBeAPositiveNumber() throws Exception {
        for (String body : List.of("{}", "{ \"totalCapacity\": 0 }", "{ \"totalCapacity\": -5 }", "{ \"totalCapacity\": \"abc\" }")) {
            for (String path : List.of(EVENT_CAPACITY, VENUE_CAPACITY)) {
                mockMvc.perform(put(path).with(tokenWithRoles("admin")).contentType(MediaType.APPLICATION_JSON).content(body))
                        .andExpect(status().isBadRequest());
            }
        }
        verifyNoInteractions(inventoryService);
    }

    private static MockHttpServletRequestBuilder setCapacity(String path) {
        return put(path).contentType(MediaType.APPLICATION_JSON).content("{ \"totalCapacity\": 22500 }");
    }

    private static MockHttpServletRequestBuilder reserve() {
        return post("/api/v1/inventory/event/1/reservations").contentType(MediaType.APPLICATION_JSON)
                .content("{ \"bookingId\": \"0b6f6f62-4f7e-4c3a-9d0e-3c5b9a1d2e11\", \"tickets\": 1 }");
    }

    // A fake token with Keycloak-style roles, read by the same converter as in production
    private static RequestPostProcessor tokenWithRoles(String... keycloakRoles) {
        return jwt()
                .jwt(token -> token.claim("realm_access", Map.of("roles", List.of(keycloakRoles))))
                .authorities(new KeycloakRoleConverter());
    }
}
