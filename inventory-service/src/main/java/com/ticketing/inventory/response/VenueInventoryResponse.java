package com.ticketing.inventory.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class VenueInventoryResponse {
    private Long venueId;
    private String venueName;
    private String address;
    private String city;
    private String country;
    private Long totalCapacity;
}
