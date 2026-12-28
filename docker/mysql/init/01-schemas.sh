#!/bin/sh
# Database per service: one schema and one user per service, each user allowed only into its own schema.
# MySQL runs this once, when it starts with an empty data volume (/docker-entrypoint-initdb.d).
# The entrypoint may source this file instead of running it, so: no "set -u" and no "exit".
# Passwords come from .env; use letters and digits only, since they are written into SQL.

: "${MYSQL_ROOT_PASSWORD:?MYSQL_ROOT_PASSWORD is not set}"
: "${INVENTORY_DB_PASSWORD:?INVENTORY_DB_PASSWORD is not set in .env}"
: "${BOOKING_DB_PASSWORD:?BOOKING_DB_PASSWORD is not set in .env}"
: "${ORDER_DB_PASSWORD:?ORDER_DB_PASSWORD is not set in .env}"

mysql --protocol=socket -uroot -p"${MYSQL_ROOT_PASSWORD}" <<SQL
CREATE DATABASE IF NOT EXISTS inventory CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS booking   CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS orders    CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

CREATE USER IF NOT EXISTS 'inventory_svc'@'%' IDENTIFIED BY '${INVENTORY_DB_PASSWORD}';
CREATE USER IF NOT EXISTS 'booking_svc'@'%'   IDENTIFIED BY '${BOOKING_DB_PASSWORD}';
CREATE USER IF NOT EXISTS 'order_svc'@'%'     IDENTIFIED BY '${ORDER_DB_PASSWORD}';

GRANT ALL PRIVILEGES ON inventory.* TO 'inventory_svc'@'%';
GRANT ALL PRIVILEGES ON booking.*   TO 'booking_svc'@'%';
GRANT ALL PRIVILEGES ON orders.*    TO 'order_svc'@'%';
SQL
