package com.ticketing.gateway.config;

import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.InetSocketAddress;

// A tiny stand-in for inventory-service, so requests the gateway lets through get a normal 200 answer
final class StubInventory {

    private static HttpServer server;

    private StubInventory() {
    }

    static synchronized String url() {
        if (server == null) {
            try {
                server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
            server.createContext("/", exchange -> {
                // Read the whole request first, like a real server. The gateway forwards every request with a
                // streamed body (empty for GET); answering before it is finished races the JDK HTTP client, which
                // can then fail with a NullPointerException in Http1Exchange.requestMoreBody
                exchange.getRequestBody().readAllBytes();
                byte[] body = "[]".getBytes();
                exchange.getResponseHeaders().add("Content-Type", "application/json");
                exchange.sendResponseHeaders(200, body.length);
                exchange.getResponseBody().write(body);
                exchange.close();
            });
            server.start();
        }
        return "http://127.0.0.1:" + server.getAddress().getPort();
    }
}
