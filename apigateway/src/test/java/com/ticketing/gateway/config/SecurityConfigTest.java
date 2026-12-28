package com.ticketing.gateway.config;

import com.ticketing.gateway.security.KeycloakRoleConverter;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultMatcher;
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

@WebMvcTest
@Import(SecurityConfig.class)
@ExtendWith(OutputCaptureExtension.class)
class SecurityConfigTest {

    private static final String EVENTS = "/api/v1/inventory/events";
    private static final String VENUE_CAPACITY = "/api/v1/inventory/venue/1/capacity/22500";
    private static final String BOOKING = "/api/v1/booking";
    private static final String RESERVATIONS = "/api/v1/inventory/event/1/reservations";

    @Autowired
    private MockMvc mockMvc;

    // Never really used: the fake tokens below skip decoding
    @MockitoBean
    private JwtDecoder jwtDecoder;

    // The catalogue is public: the website shows events without sign-in
    @Test
    void noToken_viewEvents_isAllowed() throws Exception {
        mockMvc.perform(get(EVENTS)).andExpect(allowed());
        mockMvc.perform(get("/api/v1/inventory/event/1")).andExpect(allowed());
    }

    @Test
    void noToken_bookingStatus_returns401() throws Exception {
        mockMvc.perform(get(BOOKING + "/42")).andExpect(status().isUnauthorized());
    }

    @Test
    void user_canReadBookings() throws Exception {
        mockMvc.perform(get(BOOKING).with(tokenWithRoles("user"))).andExpect(allowed());
        mockMvc.perform(get(BOOKING + "/42").with(tokenWithRoles("user"))).andExpect(allowed());
    }

    // Reservations are internal (order-service calls inventory directly): never through the gateway
    @Test
    void reservations_areDeniedForEveryone() throws Exception {
        mockMvc.perform(get(RESERVATIONS)).andExpect(status().isUnauthorized());
        mockMvc.perform(get(RESERVATIONS).with(tokenWithRoles("admin", "user"))).andExpect(status().isForbidden());
        mockMvc.perform(post(RESERVATIONS).with(tokenWithRoles("admin", "user"))).andExpect(status().isForbidden());
        mockMvc.perform(get(RESERVATIONS + "/7").with(tokenWithRoles("admin"))).andExpect(status().isForbidden());
    }

    @Test
    void noToken_book_returns401() throws Exception {
        mockMvc.perform(post(BOOKING)).andExpect(status().isUnauthorized());
    }

    @Test
    void user_canViewEventsAndBook() throws Exception {
        mockMvc.perform(get(EVENTS).with(tokenWithRoles("user"))).andExpect(allowed());
        mockMvc.perform(post(BOOKING).with(tokenWithRoles("user"))).andExpect(allowed());
    }

    @Test
    void user_cannotChangeCapacity() throws Exception {
        mockMvc.perform(put(VENUE_CAPACITY).with(tokenWithRoles("user"))).andExpect(status().isForbidden());
    }

    @Test
    void admin_canChangeCapacity_butCannotBook() throws Exception {
        mockMvc.perform(put(VENUE_CAPACITY).with(tokenWithRoles("admin"))).andExpect(allowed());
        mockMvc.perform(post(BOOKING).with(tokenWithRoles("admin"))).andExpect(status().isForbidden());
    }

    @Test
    void unknownRolesOnly_areDenied() throws Exception {
        mockMvc.perform(post(BOOKING).with(tokenWithRoles("offline_access"))).andExpect(status().isForbidden());
    }

    @Test
    void anyOtherRequest_isDenied() throws Exception {
        mockMvc.perform(delete(EVENTS).with(tokenWithRoles("user", "admin"))).andExpect(status().isForbidden());
    }

    @Test
    void healthProbe_isPublic() throws Exception {
        mockMvc.perform(get("/actuator/health/readiness")).andExpect(allowed());
    }

    @Test
    void noToken_isWrittenToSecurityLog(CapturedOutput output) throws Exception {
        mockMvc.perform(post(BOOKING)).andExpect(status().isUnauthorized());

        assertThat(output).contains("status=401 user=anonymous method=POST path=/api/v1/booking");
    }

    @Test
    void wrongRole_isWrittenToSecurityLog(CapturedOutput output) throws Exception {
        mockMvc.perform(post(BOOKING).with(tokenWithRoles("admin"))).andExpect(status().isForbidden());

        // "user" is the default subject of the fake token
        assertThat(output).contains("status=403 user=user method=POST path=/api/v1/booking");
    }

    // A fake token with Keycloak-style roles, read by YOUR converter (like in production)
    private static RequestPostProcessor tokenWithRoles(String... keycloakRoles) {
        return jwt()
                .jwt(token -> token.claim("realm_access", Map.of("roles", List.of(keycloakRoles))))
                .authorities(new KeycloakRoleConverter());
    }

    // Security let the request through. There are no routes in this test, so it ends as 404: that's fine.
    private static ResultMatcher allowed() {
        return result -> assertThat(result.getResponse().getStatus()).isNotIn(401, 403);
    }
}