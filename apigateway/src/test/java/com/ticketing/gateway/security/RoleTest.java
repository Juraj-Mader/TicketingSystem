package com.ticketing.gateway.security;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class RoleTest {

    @Test
    void fromKeycloakName_knownRole_returnsEnum() {
        assertThat(Role.fromKeycloakName("user")).contains(Role.USER);
        assertThat(Role.fromKeycloakName("admin")).contains(Role.ADMIN);
    }

    @Test
    void fromKeycloakName_unknownRole_returnsEmpty() {
        assertThat(Role.fromKeycloakName("offline_access")).isEmpty();
        // Keycloak sends lower case, so the enum's constant name must not match
        assertThat(Role.fromKeycloakName("USER")).isEmpty();
    }

    @Test
    void authority_hasSpringRolePrefix() {
        assertThat(Role.ADMIN.authority()).isEqualTo("ROLE_ADMIN");
    }
}