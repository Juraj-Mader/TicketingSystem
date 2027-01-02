package com.ticketing.inventory.config;

import com.ticketing.inventory.security.KeycloakRoleConverter;
import com.ticketing.inventory.security.Role;
import jakarta.servlet.DispatcherType;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;

// Inventory checks every token itself instead of trusting that only the gateway can reach it.
// Accepted tokens: issued by our realm, audience "ticketing-api" (forwarded by the gateway)
// or "inventory-service" (order-service's own token), see application.properties.
@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
                .authorizeHttpRequests(auth -> auth
                        // The error page (an internal forward): the original request was already checked.
                        // Without this, every unexpected 500 would reach the caller as a 401
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        // Docker health checks and API docs stay public
                        .requestMatchers("/actuator/health/**", "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                        // The catalogue is public: the website shows it without sign-in
                        .requestMatchers(HttpMethod.GET, "/api/v1/inventory/**").permitAll()
                        // Only order-service reserves tickets and gives them back (the gateway never forwards these paths)
                        .requestMatchers(HttpMethod.POST, "/api/v1/inventory/event/*/reservations").hasRole(Role.SERVICE.name())
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/inventory/event/*/reservations/*").hasRole(Role.SERVICE.name())
                        // Capacity changes are back-office work
                        .requestMatchers(HttpMethod.PUT, "/api/v1/inventory/event/*/capacity").hasRole(Role.ADMIN.name())
                        .requestMatchers(HttpMethod.PUT, "/api/v1/inventory/venue/*/capacity").hasRole(Role.ADMIN.name())
                        // Default deny: everything not allowed above is blocked
                        .anyRequest().denyAll())
                .oauth2ResourceServer(oauth -> oauth.jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter())))
                // A REST API with tokens keeps no login sessions, so CSRF protection isn't needed
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .csrf(csrf -> csrf.disable())
                .build();
    }

    private static JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(new KeycloakRoleConverter());
        return converter;
    }
}
