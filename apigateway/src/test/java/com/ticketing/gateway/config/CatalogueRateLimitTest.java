package com.ticketing.gateway.config;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// The public catalogue is limited per client IP (anyone may call it, so there is no user to count)
@SpringBootTest(properties = {
        "ticketing.rate-limit.catalogue.capacity=2"
})
@AutoConfigureMockMvc
class CatalogueRateLimitTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @DynamicPropertySource
    static void inventory(DynamicPropertyRegistry registry) {
        registry.add("INVENTORY_SERVICE_URL", StubInventory::url);
    }

    @Test
    void catalogue_overLimit_returns429ProblemDetail() throws Exception {
        mockMvc.perform(events("10.0.0.1"));
        mockMvc.perform(events("10.0.0.1"));

        mockMvc.perform(events("10.0.0.1"))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", "30"))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.code").value("RATE_LIMITED"));
    }

    @Test
    void catalogue_limitIsPerIp() throws Exception {
        mockMvc.perform(events("10.0.0.2"));
        mockMvc.perform(events("10.0.0.2"));
        mockMvc.perform(events("10.0.0.2")).andExpect(status().isTooManyRequests());

        mockMvc.perform(events("10.0.0.3"))
                .andExpect(result -> assertThat(result.getResponse().getStatus()).isNotEqualTo(429));
    }

    // Anyone can send this header, so it only counts behind a proxy we trust (off by default)
    @Test
    void forwardedFor_isIgnoredByDefault() throws Exception {
        mockMvc.perform(events("10.0.0.4").header("X-Forwarded-For", "1.1.1.1"));
        mockMvc.perform(events("10.0.0.4").header("X-Forwarded-For", "1.1.1.2"));

        mockMvc.perform(events("10.0.0.4").header("X-Forwarded-For", "1.1.1.3"))
                .andExpect(status().isTooManyRequests());
    }

    // Each test uses its own IPs: the buckets live as long as the Spring context, which tests share
    static MockHttpServletRequestBuilder events(String clientIp) {
        return get("/api/v1/inventory/events").with(request -> {
            request.setRemoteAddr(clientIp);
            return request;
        });
    }
}
