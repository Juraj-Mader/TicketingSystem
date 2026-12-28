-- Demo customer 1 = Keycloak user "demo-user" (fixed id in docker/keycloak/realms/ticketing-security-realm-realm.json)

INSERT INTO customer (id, name, email, address, keycloak_id)
VALUES (1, 'Jozko Mrkvicka', 'jozko.mrkvicka@sxlovexnsko.com', 'Bratislavova 12', '8f2b6c1e-4d3a-4b7e-9a51-2c6e0f9d7b13');
