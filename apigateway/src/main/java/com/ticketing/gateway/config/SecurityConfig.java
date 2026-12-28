package com.ticketing.gateway.config;

import com.ticketing.gateway.security.SecurityEventLogger;
import com.ticketing.gateway.security.KeycloakRoleConverter;
import com.ticketing.gateway.security.Role;
import jakarta.servlet.DispatcherType;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.web.util.UrlPathHelper;

import java.util.Arrays;

@Configuration
public class SecurityConfig {

    @Value("${security.excluded.urls}")
    private String[] excludedUrls;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity httpSecurity) throws Exception {
        SecurityEventLogger securityEventLogger = new SecurityEventLogger();
        return httpSecurity
                .authorizeHttpRequests(auth -> auth
                        // Internal forwards (circuit breaker fallback, error page): the original request was already checked
                        .dispatcherTypeMatchers(DispatcherType.FORWARD, DispatcherType.ERROR).permitAll()
                        // Reservations are internal (order-service calls inventory directly): never through the gateway
                        .requestMatchers(reservations()).denyAll()
                        .requestMatchers(excludedUrls).permitAll()
                        // The catalogue is public (the website shows it without sign-in), limited per IP in InventoryRouteConfig
                        .requestMatchers(HttpMethod.GET, "/api/v1/inventory/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/booking/**").hasRole(Role.USER.name())
                        .requestMatchers(HttpMethod.GET, "/api/v1/booking/**").hasRole(Role.USER.name())
                        .requestMatchers(HttpMethod.PUT, "/api/v1/inventory/**").hasRole(Role.ADMIN.name())
                        // Default deny: everything not allowed above is blocked
                        .anyRequest().denyAll())
                // Bad token → first block; no token or wrong role → second block
                .oauth2ResourceServer(oauth -> oauth
                        .authenticationEntryPoint(securityEventLogger)
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter())))
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint(securityEventLogger)
                        .accessDeniedHandler(securityEventLogger))
                // A REST API with tokens keeps no login sessions, so CSRF protection isn't needed
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .csrf(csrf -> csrf.disable())
                .build();
    }

    // Any path with a "reservations" segment, compared after decoding (so %72eservations counts too)
    private static RequestMatcher reservations() {
        UrlPathHelper paths = new UrlPathHelper();
        return request -> Arrays.asList(paths.getPathWithinApplication(request).split("/")).contains("reservations");
    }

    // Uses your converter from 2.2.2 to read the roles from the token
    private JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(new KeycloakRoleConverter());
        return converter;
    }
}