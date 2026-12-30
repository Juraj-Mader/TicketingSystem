# syntax=docker/dockerfile:1
# One Dockerfile for all services. The service is chosen with the build argument MODULE.

# Stage 1: build the JAR
FROM maven:3.10.2-eclipse-temurin-27 AS build
ARG MODULE
WORKDIR /app
COPY . .
RUN --mount=type=cache,target=/root/.m2 \
    mvn -B -q -pl ${MODULE} -am package -DskipTests

# Stage 2: run the JAR
FROM eclipse-temurin:21-jre
ARG MODULE
# Normal user without admin rights, so a hacked app can't control the container
RUN groupadd --system app && useradd --system --gid app app
WORKDIR /app
COPY --from=build /app/${MODULE}/target/*.jar app.jar
# Everything after this line runs as "app", not root
USER app
ENTRYPOINT ["java", "-jar", "app.jar"]