package com.ticketing.inventory.controller;

import com.ticketing.inventory.config.SecurityConfig;
import com.ticketing.inventory.exception.ErrorCode;
import com.ticketing.inventory.exception.NotEnoughTicketsException;
import com.ticketing.inventory.exception.ResourceNotFoundException;
import com.ticketing.inventory.response.ReservationResponse;
import com.ticketing.inventory.security.KeycloakRoleConverter;
import com.ticketing.inventory.service.InventoryService;
import com.ticketing.inventory.service.ReservationService;
import com.ticketing.inventory.service.ReservationService.ReservationResult;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// The reservation endpoint order-service calls: 201 new, 200 already reserved, ProblemDetail errors
@WebMvcTest(InventoryController.class)
@Import(SecurityConfig.class)
class ReservationControllerTest {

    private static final String URL = "/api/v1/inventory/event/1/reservations";
    private static final String BOOKING_ID = "0b6f6f62-4f7e-4c3a-9d0e-3c5b9a1d2e11";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private InventoryService inventoryService;

    @MockitoBean
    private ReservationService reservationService;

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @Test
    void newReservation_returns201() throws Exception {
        when(reservationService.reserve(1L, BOOKING_ID, 2L)).thenReturn(result(true));

        mockMvc.perform(reserve(body(BOOKING_ID, 2)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.bookingId").value(BOOKING_ID))
                .andExpect(jsonPath("$.tickets").value(2));
    }

    @Test
    void existingReservation_returns200() throws Exception {
        when(reservationService.reserve(1L, BOOKING_ID, 2L)).thenReturn(result(false));

        mockMvc.perform(reserve(body(BOOKING_ID, 2))).andExpect(status().isOk());
    }

    @Test
    void notEnoughTickets_returns409() throws Exception {
        when(reservationService.reserve(eq(1L), anyString(), anyLong()))
                .thenThrow(new NotEnoughTicketsException("Not enough tickets"));

        mockMvc.perform(reserve(body(BOOKING_ID, 2)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("NOT_ENOUGH_TICKETS"));
    }

    @Test
    void unknownEvent_returns404() throws Exception {
        when(reservationService.reserve(eq(1L), anyString(), anyLong()))
                .thenThrow(new ResourceNotFoundException(ErrorCode.EVENT_NOT_FOUND, "Event not found: 1"));

        mockMvc.perform(reserve(body(BOOKING_ID, 2)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("EVENT_NOT_FOUND"));
    }

    @Test
    void invalidBody_returns400() throws Exception {
        mockMvc.perform(reserve(body("not-a-uuid", 2)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        mockMvc.perform(reserve(body(BOOKING_ID, 0)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        mockMvc.perform(reserve("{ \"tickets\": 1 }"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));

        verifyNoInteractions(reservationService);
    }

    @Test
    void release_returns204() throws Exception {
        mockMvc.perform(delete(URL + "/" + BOOKING_ID).with(serviceToken())).andExpect(status().isNoContent());

        verify(reservationService).release(1L, BOOKING_ID);
    }

    @Test
    void release_unknownReservation_returns404() throws Exception {
        doThrow(new ResourceNotFoundException(ErrorCode.RESERVATION_NOT_FOUND, "No reservation"))
                .when(reservationService).release(1L, BOOKING_ID);

        mockMvc.perform(delete(URL + "/" + BOOKING_ID).with(serviceToken()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("RESERVATION_NOT_FOUND"));
    }

    private static MockHttpServletRequestBuilder reserve(String body) {
        return post(URL).with(serviceToken()).contentType(MediaType.APPLICATION_JSON).content(body);
    }

    private static String body(String bookingId, int tickets) {
        return "{ \"bookingId\": \"" + bookingId + "\", \"tickets\": " + tickets + " }";
    }

    private static ReservationResult result(boolean created) {
        return new ReservationResult(new ReservationResponse(BOOKING_ID, 1L, 2L, Instant.now()), created);
    }

    private static RequestPostProcessor serviceToken() {
        return jwt()
                .jwt(token -> token.claim("realm_access", Map.of("roles", List.of("service"))))
                .authorities(new KeycloakRoleConverter());
    }
}
