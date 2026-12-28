package com.ticketing.inventory.security;

import java.util.Optional;

// The realm roles Keycloak sends in lower case ("user", "admin", "service")
public enum Role {

    USER("user"),
    ADMIN("admin"),
    // Another backend service (order-service) with its own client-credentials token
    SERVICE("service");

    private final String keycloakName;

    Role(String keycloakName) {
        this.keycloakName = keycloakName;
    }

    // Spring Security expects roles with the "ROLE_" prefix - ("ROLE_USER")
    public String authority() {
        return "ROLE_" + name();
    }

    // Keycloak also sends its own technical roles (offline_access, ...): those return empty and are ignored
    public static Optional<Role> fromKeycloakName(String keycloakName) {
        for (Role role : values()) {
            if (role.keycloakName.equals(keycloakName)) {
                return Optional.of(role);
            }
        }
        return Optional.empty();
    }
}