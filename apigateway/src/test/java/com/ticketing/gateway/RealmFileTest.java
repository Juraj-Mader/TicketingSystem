package com.ticketing.gateway;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

// Checks the Keycloak realm file that docker compose imports: who may log in how, and which audience each token gets
class RealmFileTest {

    private static JsonNode realm;

    @BeforeAll
    static void readRealm() throws Exception {
        Path file = Path.of("..", "docker", "keycloak", "realms", "ticketing-security-realm-realm.json");
        realm = new ObjectMapper().readTree(Files.readString(file));
    }

    @Test
    void webClient_hasNoPasswordLogin() {
        JsonNode web = client("ticketing-web");

        assertThat(web.path("publicClient").asBoolean()).isTrue();
        assertThat(web.path("directAccessGrantsEnabled").asBoolean()).isFalse();
        assertThat(web.path("standardFlowEnabled").asBoolean()).isTrue();
        assertThat(web.path("attributes").path("pkce.code.challenge.method").asString()).isEqualTo("S256");
    }

    @Test
    void orderServiceClient_isServiceAccountForInventory() {
        JsonNode order = client("order-service");

        assertThat(order.path("publicClient").asBoolean()).isFalse();
        assertThat(order.path("serviceAccountsEnabled").asBoolean()).isTrue();
        assertThat(order.path("standardFlowEnabled").asBoolean()).isFalse();
        assertThat(order.path("directAccessGrantsEnabled").asBoolean()).isFalse();
        assertThat(order.path("implicitFlowEnabled").asBoolean()).isFalse();
        assertThat(order.path("secret").asString()).isEqualTo("${ORDER_SERVICE_CLIENT_SECRET}");
        assertThat(audiences(order)).containsExactly("inventory-service");
        assertThat(serviceAccountRoles("order-service")).contains("service");
    }

    @Test
    void e2eClient_isConfidentialPasswordClientForApi() {
        JsonNode e2e = client("ticketing-e2e");

        assertThat(e2e.path("publicClient").asBoolean()).isFalse();
        assertThat(e2e.path("directAccessGrantsEnabled").asBoolean()).isTrue();
        assertThat(e2e.path("standardFlowEnabled").asBoolean()).isFalse();
        assertThat(e2e.path("serviceAccountsEnabled").asBoolean()).isFalse();
        assertThat(e2e.path("secret").asString()).isEqualTo("${TICKETING_E2E_CLIENT_SECRET}");
        assertThat(audiences(e2e)).containsExactly("ticketing-api");
    }

    @Test
    void serviceRole_exists() {
        List<String> roles = new ArrayList<>();
        realm.path("roles").path("realm").forEach(role -> roles.add(role.path("name").asString()));

        assertThat(roles).contains("user", "admin", "service");
    }

    private static JsonNode client(String clientId) {
        for (JsonNode client : realm.path("clients")) {
            if (clientId.equals(client.path("clientId").asString())) {
                return client;
            }
        }
        throw new AssertionError("client missing from realm file: " + clientId);
    }

    private static List<String> audiences(JsonNode client) {
        List<String> audiences = new ArrayList<>();
        client.path("protocolMappers").forEach(mapper -> {
            if ("oidc-audience-mapper".equals(mapper.path("protocolMapper").asString())) {
                audiences.add(mapper.path("config").path("included.custom.audience").asString());
            }
        });
        return audiences;
    }

    private static List<String> serviceAccountRoles(String clientId) {
        for (JsonNode user : realm.path("users")) {
            if (clientId.equals(user.path("serviceAccountClientId").asString())) {
                List<String> roles = new ArrayList<>();
                user.path("realmRoles").forEach(role -> roles.add(role.asString()));
                return roles;
            }
        }
        throw new AssertionError("no service account user for " + clientId);
    }
}
