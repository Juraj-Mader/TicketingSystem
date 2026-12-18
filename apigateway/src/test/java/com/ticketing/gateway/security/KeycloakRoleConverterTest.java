package com.ticketing.gateway.security;

import org.junit.jupiter.api.Test;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class KeycloakRoleConverterTest {

    private final KeycloakRoleConverter converter = new KeycloakRoleConverter();

    @Test
    void knownRoles_becomeSpringRoles_unknownAreIgnored() {
        Jwt jwt = token(Map.of("realm_access", Map.of("roles", List.of("user", "offline_access"))));

        assertThat(converter.convert(jwt))
                .extracting(GrantedAuthority::getAuthority)
                .containsExactly("ROLE_USER");
    }

    @Test
    void missingRealmAccess_givesNoRoles() {
        Jwt jwt = token(Map.of("sub", "someone"));

        assertThat(converter.convert(jwt)).isEmpty();
    }

    // A token built in memory: no Keycloak needed
    private static Jwt token(Map<String, Object> claims) {
        return Jwt.withTokenValue("test-token")
                .header("alg", "none")
                .claims(c -> c.putAll(claims))
                .build();
    }
}