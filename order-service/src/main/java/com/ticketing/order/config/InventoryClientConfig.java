package com.ticketing.order.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.client.AuthorizedClientServiceOAuth2AuthorizedClientManager;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClientManager;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClientProviderBuilder;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClientService;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.web.client.OAuth2ClientHttpRequestInterceptor;
import org.springframework.web.client.RestClient;

// order-service calls inventory with its own token (client credentials, client "order-service", role "service").
// Spring Security fetches the token from Keycloak, caches it and fetches a new one when it expires.
@Configuration
public class InventoryClientConfig {

    // spring.security.oauth2.client.registration.inventory.* in application.properties
    public static final String REGISTRATION_ID = "inventory";

    // The service-based manager works outside HTTP requests, e.g. in the Kafka listener thread
    @Bean
    public OAuth2AuthorizedClientManager inventoryClientManager(ClientRegistrationRepository registrations,
                                                                OAuth2AuthorizedClientService authorizedClients) {
        return serviceClientManager(registrations, authorizedClients);
    }

    @Bean
    public RestClient inventoryRestClient(RestClient.Builder builder,
                                          OAuth2AuthorizedClientManager inventoryClientManager,
                                          @Value("${inventory.service.url}") String inventoryServiceUrl) {
        return buildInventoryRestClient(builder, inventoryClientManager, inventoryServiceUrl);
    }

    public static OAuth2AuthorizedClientManager serviceClientManager(ClientRegistrationRepository registrations,
                                                                     OAuth2AuthorizedClientService authorizedClients) {
        AuthorizedClientServiceOAuth2AuthorizedClientManager manager =
                new AuthorizedClientServiceOAuth2AuthorizedClientManager(registrations, authorizedClients);
        manager.setAuthorizedClientProvider(OAuth2AuthorizedClientProviderBuilder.builder().clientCredentials().build());
        return manager;
    }

    public static RestClient buildInventoryRestClient(RestClient.Builder builder,
                                                      OAuth2AuthorizedClientManager clientManager,
                                                      String inventoryServiceUrl) {
        // Adds "Authorization: Bearer <order-service token>" to every call
        OAuth2ClientHttpRequestInterceptor tokenInterceptor = new OAuth2ClientHttpRequestInterceptor(clientManager);
        tokenInterceptor.setClientRegistrationIdResolver(request -> REGISTRATION_ID);
        return builder.baseUrl(inventoryServiceUrl).requestInterceptor(tokenInterceptor).build();
    }
}
