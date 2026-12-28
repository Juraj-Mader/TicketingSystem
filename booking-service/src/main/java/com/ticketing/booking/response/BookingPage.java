package com.ticketing.booking.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

// One page of the caller's bookings, newest first
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingPage {
    private List<BookingResponse> items;
    private int page;
    private int size;
    private long totalItems;
    private int totalPages;
}
