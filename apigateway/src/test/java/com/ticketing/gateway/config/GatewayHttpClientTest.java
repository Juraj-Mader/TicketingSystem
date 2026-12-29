package com.ticketing.gateway.config;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.http.client.ClientHttpRequestFactoryBuilder;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.client.HttpComponentsClientHttpRequestFactory;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import static org.assertj.core.api.Assertions.assertThat;

// The gateway forwards every request with a streamed body (empty for a GET). The JDK HTTP client (21 to 26)
// throws a NullPointerException in Http1Exchange.requestMoreBody when such a body ends before it has stored
// its body subscriber, which turned an occasional forward into a 500. Apache HttpClient writes the body on
// the calling thread, so it has no such race.
@SpringBootTest
class GatewayHttpClientTest {

    @Autowired
    private ClientHttpRequestFactoryBuilder<?> requestFactoryBuilder;

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @Test
    void forwardsWithApacheHttpClient_notTheJdkClient() {
        assertThat(requestFactoryBuilder.build()).isInstanceOf(HttpComponentsClientHttpRequestFactory.class);
    }
}
