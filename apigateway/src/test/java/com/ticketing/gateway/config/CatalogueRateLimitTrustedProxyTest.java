package com.ticketing.gateway.config;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static com.ticketing.gateway.config.CatalogueRateLimitTest.events;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Behind a trusted proxy every request comes from the proxy's IP; the proxy appends the real client as the last entry
@SpringBootTest(properties = {
        "ticketing.rate-limit.catalogue.capacity=2",
        "ticketing.rate-limit.catalogue.trust-forwarded-for=true"
})
@AutoConfigureMockMvc
class CatalogueRateLimitTrustedProxyTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @DynamicPropertySource
    static void inventory(DynamicPropertyRegistry registry) {
        registry.add("INVENTORY_SERVICE_URL", StubInventory::url);
    }

    @Test
    void forwardedFor_whenTrusted_countsTheLastEntry() throws Exception {
        // A client's own fake first entry changes nothing: the last one is what the proxy saw
        mockMvc.perform(events("10.9.9.9").header("X-Forwarded-For", "6.6.6.1, 203.0.113.5"));
        mockMvc.perform(events("10.9.9.9").header("X-Forwarded-For", "6.6.6.2, 203.0.113.5"));
        mockMvc.perform(events("10.9.9.9").header("X-Forwarded-For", "6.6.6.3, 203.0.113.5"))
                .andExpect(status().isTooManyRequests());

        // Another real client behind the same proxy has its own bucket
        mockMvc.perform(events("10.9.9.9").header("X-Forwarded-For", "203.0.113.6"))
                .andExpect(result -> assertThat(result.getResponse().getStatus()).isNotEqualTo(429));
    }
}
