package com.ticketing.inventory;

import org.junit.jupiter.api.Test;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mysql.MySQLContainer;
import org.testcontainers.utility.MountableFile;

import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.HashMap;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

// Runs the real init script from docker/mysql/init in a real MySQL and checks that
// every service user can only reach its own schema
@Testcontainers
class DatabaseOwnershipTest {

    private static final String INVENTORY_PASSWORD = "inventoryTest1";
    // Quote, backslash, space and dollar: the init script must escape these, not break on them
    private static final String BOOKING_PASSWORD = "it's a \\back$lash";

    @Container
    static MySQLContainer mysql = new MySQLContainer("mysql:8.4.13")
            .withEnv("INVENTORY_DB_PASSWORD", INVENTORY_PASSWORD)
            .withEnv("BOOKING_DB_PASSWORD", BOOKING_PASSWORD)
            .withEnv("ORDER_DB_PASSWORD", "orderTest1")
            .withCopyFileToContainer(
                    MountableFile.forHostPath(Path.of("..", "docker", "mysql", "init", "01-schemas.sh")),
                    "/docker-entrypoint-initdb.d/01-schemas.sh");

    @Test
    void inventoryUser_canCreateTablesInItsOwnSchema() throws SQLException {
        try (Connection connection = connect("inventory", "inventory_svc", INVENTORY_PASSWORD);
             Statement statement = connection.createStatement()) {
            statement.execute("CREATE TABLE inventory.ownership_check (id INT)");
            statement.execute("DROP TABLE inventory.ownership_check");
        }
    }

    @Test
    void bookingUser_withSpecialCharactersInPassword_canLogIn() throws SQLException {
        try (Connection connection = connect("booking", "booking_svc", BOOKING_PASSWORD);
             Statement statement = connection.createStatement()) {
            statement.execute("CREATE TABLE booking.password_check (id INT)");
            statement.execute("DROP TABLE booking.password_check");
        }
    }

    @Test
    void inventoryUser_cannotReadBookingSchema() throws SQLException {
        try (Connection connection = connect("inventory", "inventory_svc", INVENTORY_PASSWORD);
             Statement statement = connection.createStatement()) {
            assertThatThrownBy(() -> statement.executeQuery("SELECT * FROM booking.customer"))
                    .isInstanceOf(SQLException.class)
                    .hasMessageContaining("denied");
        }
    }

    @Test
    void eachServiceUser_hasGrantsOnExactlyOneSchema() throws SQLException {
        Map<String, String> grants = new HashMap<>();
        try (Connection connection = connect("mysql", "root", mysql.getPassword());
             Statement statement = connection.createStatement();
             ResultSet rows = statement.executeQuery("SELECT user, db FROM mysql.db WHERE user LIKE '%\\_svc'")) {
            while (rows.next()) {
                assertThat(grants.put(rows.getString("user"), rows.getString("db")))
                        .as("second schema for " + rows.getString("user")).isNull();
            }
        }
        assertThat(grants).containsExactlyInAnyOrderEntriesOf(Map.of(
                "inventory_svc", "inventory",
                "booking_svc", "booking",
                "order_svc", "orders"));
    }

    // Connects straight to the given schema (the container's default "test" database is off-limits to service users)
    private static Connection connect(String schema, String user, String password) throws SQLException {
        String url = "jdbc:mysql://" + mysql.getHost() + ":" + mysql.getMappedPort(3306) + "/" + schema;
        return DriverManager.getConnection(url, user, password);
    }
}
