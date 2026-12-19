-- Links a customer to their Keycloak account (the "sub" in the token)
ALTER TABLE customer
    ADD COLUMN keycloak_id VARCHAR(36) NULL,
    ADD CONSTRAINT uk_customer_keycloak_id UNIQUE (keycloak_id);

-- Demo customer 1 = Keycloak user "demo-user" (fixed ID in the realm file)
UPDATE customer
SET keycloak_id = '8f2b6c1e-4d3a-4b7e-9a51-2c6e0f9d7b13'
WHERE id = 1;