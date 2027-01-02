package com.ticketing.booking.controller;

import com.ticketing.booking.exception.CancellationRefusedException;
import com.ticketing.booking.exception.ErrorCode;
import com.ticketing.booking.exception.NotEnoughTicketsException;
import com.ticketing.booking.exception.ResourceNotFoundException;
import com.ticketing.booking.request.BookingRequest;
import com.ticketing.booking.response.BookingResponse;
import com.ticketing.booking.response.BookingPage;
import com.ticketing.booking.entity.BookingStatus;
import java.time.Instant;
import java.util.List;
import com.ticketing.booking.service.BookingService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClientException;
import org.springframework.http.HttpStatus;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.RequestDispatcher;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import com.ticketing.booking.config.SecurityConfig;
import org.springframework.context.annotation.Import;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import java.math.BigDecimal;

import static org.mockito.ArgumentMatchers.eq;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(BookingController.class)
@Import(SecurityConfig.class)
class BookingControllerTest {

    private static final String URL = "/api/v1/booking";
    private static final String KEYCLOAK_ID = "8f2b6c1e-4d3a-4b7e-9a51-2c6e0f9d7b13";
    private static final String BOOKING_ID = "0b6f6f62-4f7e-4c3a-9d0e-3c5b9a1d2e11";
    private static final String VALID_BODY = """
            { "eventId": 1, "ticketCount": 2 }
            """;

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private BookingService bookingService;

    // Never really used: demoUser() puts a ready-made token straight into the request
    @MockitoBean
    private JwtDecoder jwtDecoder;

    // A logged-in demo-user, without needing a real Keycloak
    private static RequestPostProcessor demoUser() {
        return jwt().jwt(token -> token.subject(KEYCLOAK_ID));
    }

    @Test
    void createBooking_returns202WithLocationAndPending() throws Exception {
        when(bookingService.createBooking(eq(KEYCLOAK_ID), any(BookingRequest.class))).thenReturn(response(BookingStatus.PENDING));

        mockMvc.perform(post(URL).with(demoUser()).contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isAccepted())
                .andExpect(header().string("Location", URL + "/" + BOOKING_ID))
                .andExpect(jsonPath("$.bookingId").value(BOOKING_ID))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.ticketCount").value(2))
                .andExpect(jsonPath("$.totalPrice").value(199.98));
    }

    @Test
    void getBooking_own_returns200() throws Exception {
        when(bookingService.getBooking(KEYCLOAK_ID, BOOKING_ID)).thenReturn(response(BookingStatus.CONFIRMED));

        mockMvc.perform(get(URL + "/" + BOOKING_ID).with(demoUser()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"));
    }

    // Unknown and someone else's booking answer the same, so ids can't be probed
    @Test
    void getBooking_unknownOrOthers_returns404BookingNotFound() throws Exception {
        when(bookingService.getBooking(KEYCLOAK_ID, BOOKING_ID))
                .thenThrow(new ResourceNotFoundException(ErrorCode.BOOKING_NOT_FOUND, "Booking not found: " + BOOKING_ID));

        mockMvc.perform(get(URL + "/" + BOOKING_ID).with(demoUser()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("BOOKING_NOT_FOUND"));
    }

    @Test
    void cancelBooking_returns202WithLocationAndCancelling() throws Exception {
        when(bookingService.cancelBooking(KEYCLOAK_ID, BOOKING_ID)).thenReturn(response(BookingStatus.CANCELLING));

        mockMvc.perform(post(URL + "/" + BOOKING_ID + "/cancellation").with(demoUser()))
                .andExpect(status().isAccepted())
                .andExpect(header().string("Location", URL + "/" + BOOKING_ID))
                .andExpect(jsonPath("$.status").value("CANCELLING"));
    }

    @Test
    void cancelBooking_eventStarted_returns409() throws Exception {
        when(bookingService.cancelBooking(KEYCLOAK_ID, BOOKING_ID))
                .thenThrow(new CancellationRefusedException(ErrorCode.EVENT_STARTED, "Event 1 has already started"));

        mockMvc.perform(post(URL + "/" + BOOKING_ID + "/cancellation").with(demoUser()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EVENT_STARTED"));
    }

    @Test
    void cancelBooking_withoutToken_returns401() throws Exception {
        mockMvc.perform(post(URL + "/" + BOOKING_ID + "/cancellation")).andExpect(status().isUnauthorized());
    }

    @Test
    void listBookings_returnsPage() throws Exception {
        when(bookingService.listBookings(KEYCLOAK_ID, 0, 20)).thenReturn(BookingPage.builder()
                .items(List.of(response(BookingStatus.CONFIRMED))).page(0).size(20).totalItems(1).totalPages(1).build());

        mockMvc.perform(get(URL).with(demoUser()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].bookingId").value(BOOKING_ID))
                .andExpect(jsonPath("$.totalItems").value(1));
    }

    @Test
    void listBookings_passesPageAndSize() throws Exception {
        when(bookingService.listBookings(KEYCLOAK_ID, 2, 5)).thenReturn(BookingPage.builder()
                .items(List.of()).page(2).size(5).totalItems(0).totalPages(0).build());

        mockMvc.perform(get(URL).param("page", "2").param("size", "5").with(demoUser()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(2));
    }

    @Test
    void getBooking_withoutToken_returns401() throws Exception {
        mockMvc.perform(get(URL + "/" + BOOKING_ID)).andExpect(status().isUnauthorized());
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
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

    // However inventory fails, the customer gets the same clear answer
    @ParameterizedTest
    @MethodSource("inventoryFailures")
    void createBooking_inventoryFails_returns503(RestClientException failure) throws Exception {
        when(bookingService.createBooking(eq(KEYCLOAK_ID), any(BookingRequest.class))).thenThrow(failure);

        mockMvc.perform(post(URL).with(demoUser()).contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.code").value("INVENTORY_UNAVAILABLE"));
    }

    private static List<RestClientException> inventoryFailures() {
        return List.of(new HttpServerErrorException(HttpStatus.INTERNAL_SERVER_ERROR),
                new HttpServerErrorException(HttpStatus.BAD_GATEWAY),
                new HttpClientErrorException(HttpStatus.UNAUTHORIZED),
                new RestClientException("Unreadable answer"));
    }

    private static BookingResponse response(BookingStatus status) {
        return BookingResponse.builder()
                .bookingId(BOOKING_ID).status(status).eventId(1L).ticketCount(2L)
                .totalPrice(new BigDecimal("199.98")).createdAt(Instant.parse("2026-12-28T10:00:00Z"))
                .build();
    }

    @Test
    void createBooking_negativeTickets_returns400WithFieldError() throws Exception {
        String body = """
                { "eventId": 1, "ticketCount": -5 }
                """;

        mockMvc.perform(post(URL).with(demoUser()).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.ticketCount").value("ticketCount must be greater than 0"))
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));

        verifyNoInteractions(bookingService);
    }

    @Test
    void createBooking_tooManyTickets_returns400WithFieldError() throws Exception {
        String body = """
            { "eventId": 1, "ticketCount": 11 }
            """;

        mockMvc.perform(post(URL).with(demoUser()).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.ticketCount").value("ticketCount must be at most 10"))
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));

        verifyNoInteractions(bookingService);
    }

    @Test
    void createBooking_customerMissing_returns404() throws Exception {
        when(bookingService.createBooking(eq(KEYCLOAK_ID), any(BookingRequest.class)))
                .thenThrow(new ResourceNotFoundException(ErrorCode.CUSTOMER_NOT_FOUND, "Customer not found: 1"));

        mockMvc.perform(post(URL).with(demoUser()).contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Customer not found: 1"))
                .andExpect(jsonPath("$.code").value("CUSTOMER_NOT_FOUND"));
    }

    @Test
    void createBooking_notEnoughTickets_returns409() throws Exception {
        when(bookingService.createBooking(eq(KEYCLOAK_ID), any(BookingRequest.class)))
                .thenThrow(new NotEnoughTicketsException("Not enough tickets"));

        mockMvc.perform(post(URL).with(demoUser()).contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("NOT_ENOUGH_TICKETS"));
    }

    @Test
    void createBooking_withoutToken_returns401() throws Exception {
        mockMvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(bookingService);
    }

    @Test
    void createBooking_inventoryDown_returns503() throws Exception {
        when(bookingService.createBooking(eq(KEYCLOAK_ID), any(BookingRequest.class)))
                .thenThrow(new ResourceAccessException("Connection refused"));

        mockMvc.perform(post(URL).with(demoUser()).contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.detail").value("Inventory service is not available"))
                .andExpect(jsonPath("$.code").value("INVENTORY_UNAVAILABLE"));
    }
}