package com.ticketing.inventory.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;

// Tickets taken for one booking. Written with ReservationRepository.insert, read through JPA.
@Entity
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "reservation")
public class Reservation {

    @Id
    @Column(name = "booking_id")
    private String bookingId;

    @Column(name = "event_id")
    private Long eventId;

    @Column(name = "tickets")
    private Long tickets;

    @Column(name = "created_at")
    private Instant createdAt;

    // Set when the booking was cancelled and its tickets went back on sale
    @Column(name = "released_at")
    private Instant releasedAt;
}
