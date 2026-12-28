package com.ticketing.gateway.security;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.server.resource.web.BearerTokenAuthenticationEntryPoint;
import org.springframework.security.oauth2.server.resource.web.access.BearerTokenAccessDeniedHandler;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;

import java.io.IOException;
import java.security.Principal;

// Writes every rejected request to the "SECURITY" log; Spring's own handlers still create the response
public class SecurityEventLogger implements AuthenticationEntryPoint, AccessDeniedHandler {

    private static final Logger log = LoggerFactory.getLogger("SECURITY");

    private final AuthenticationEntryPoint unauthorized = new BearerTokenAuthenticationEntryPoint();
    private final AccessDeniedHandler forbidden = new BearerTokenAccessDeniedHandler();

    // 401: no token, or an invalid one
    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response,
                         AuthenticationException exception) throws IOException, ServletException {
        unauthorized.commence(request, response, exception);
        write(request, response, exception);
    }

    // 403: valid token, but not allowed
    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response,
                       AccessDeniedException exception) throws IOException, ServletException {
        forbidden.handle(request, response, exception);
        write(request, response, exception);
    }

    private void write(HttpServletRequest request, HttpServletResponse response, Exception exception) {
        Principal user = request.getUserPrincipal();
        log.warn("status={} user={} method={} path={} ip={} reason=\"{}\"",
                response.getStatus(),
                user != null ? user.getName() : "anonymous",
                request.getMethod(),
                oneLine(request.getRequestURI()),
                request.getRemoteAddr(),
                oneLine(exception.getMessage()));
    }

    // Line breaks in the input could be used to fake extra log lines
    private static String oneLine(String text) {
        return text == null ? "" : text.replaceAll("[\\r\\n]", "_");
    }
}