const en = {
  meta: {
    description:
      "How Perfora's Java backend handles a booking, with Spring Boot, Kafka, Keycloak and MySQL.",
  },
  intro: {
    lead: "I built the backend in Java to learn how microservices talk to each other. Here you can see what happens to a booking, and what happens when something breaks.",
    github: "Source code on GitHub",
    stats: [
      { value: "4", label: "Spring Boot services" },
      { value: "5", label: "Kafka topics" },
      { value: "3", label: "database schemas" },
      { value: "178", label: "automated tests" },
    ],
    demoNote: "This website isn't connected to the backend yet. It runs on sample data in your browser, with the same rules.",
  },
  architecture: {
    title: "One way in",
    lead: "Only the gateway is reachable from outside. The services talk to each other over REST when they need an answer right away, and over Kafka when it can wait.",
    captions: [
      { title: "API gateway", text: "Checks every token, applies roles and rate limits, and is the only public port (8090)." },
      { title: "booking-service", text: "Saves bookings as PENDING with an outbox row, then waits for the result." },
      { title: "order-service", text: "Reserves the seats once per booking and sends the answer back." },
      { title: "inventory-service", text: "Owns venues, events and seat counts. One atomic update per reservation." },
    ],
  },
  flow: {
    title: "What happens after you click Book",
    steps: [
      "The website sends the booking to the API gateway.",
      "The gateway checks the token (signature, issuer, audience, role) and forwards it to the booking service.",
      "The booking service checks the token again, finds the customer and asks inventory for a quick early \"not enough tickets\".",
      "It saves the booking as PENDING together with an outbox row in one transaction, and answers 202 Accepted.",
      "A relay publishes the outbox row to the booking-events Kafka topic, so a saved booking survives a Kafka outage.",
      "The order service reserves the seats in inventory. The reservation is keyed by the booking id, so a repeated message never takes seats twice.",
      "It records the answer once per booking and sends a result through its own outbox to booking-results.",
      "The booking service marks the booking CONFIRMED or REJECTED (with a reason). The website sees it within about a second.",
    ],
    failuresTitle: "When something fails",
    failures: [
      { what: "Kafka is down", then: "Bookings are still saved as PENDING; the outbox relay sends them once Kafka is back." },
      { what: "Inventory or the orders database is down", then: "The order service retries with a growing pause (1 s to 30 s) until it works; the booking stays PENDING." },
      { what: "A booking event is unreadable", then: "It goes to the booking-events.DLT dead-letter topic and the booking becomes REJECTED / INVALID_REQUEST." },
      { what: "A cancellation can't be processed", then: "It waits in booking-cancellations.DLT and the booking stays CANCELLING. Its seats may already be back on sale, so a person decides." },
      { what: "Anything unexpected", then: "Six attempts, 1 to 16 seconds apart, then the dead-letter topic." },
      { what: "A message arrives twice", then: "Every consumer is keyed by the booking id, so nothing happens twice." },
    ],
  },
  security: {
    title: "How it is secured",
    items: [
      { title: "Tokens checked twice", text: "Keycloak JWTs are verified at the gateway and again in booking and inventory: signature, issuer and audience." },
      { title: "Roles and default deny", text: "Each route names the role it needs; anything not listed is refused." },
      { title: "Service accounts", text: "The order service calls inventory with its own client-credentials token, not a user's." },
      { title: "Rate limits", text: "5 bookings, 10 cancellations and 60 booking reads per user per minute, 60 catalogue requests per IP. Over that: 429 with Retry-After." },
      { title: "Login protection", text: "Keycloak locks an account after repeated failed logins and requires 12+ character passwords." },
      { title: "A security log", text: "Every 401 and 403 is logged with user, path and IP, with line breaks stripped so log lines can't be faked." },
      { title: "Hardened containers", text: "Non-root users, pinned image versions, credentials only in environment files." },
    ],
  },
  api: {
    title: "Endpoints and errors",
    lead: "Every error has a code, and the website uses it to pick the message you see.",
    endpointsTitle: "Endpoints (all through the gateway)",
    endpoints: [
      { method: "GET", path: "/api/v1/inventory/events", what: "List all events", role: "public" },
      { method: "GET", path: "/api/v1/inventory/event/{id}", what: "One event with seats left and price", role: "public" },
      { method: "POST", path: "/api/v1/booking", what: "Create a booking (202, PENDING)", role: "user" },
      { method: "GET", path: "/api/v1/booking/{id}", what: "One of my bookings with its status", role: "user" },
      { method: "GET", path: "/api/v1/booking?page&size", what: "My bookings, newest first", role: "user" },
      { method: "POST", path: "/api/v1/booking/{id}/cancellation", what: "Cancel a confirmed booking (202, CANCELLING)", role: "user" },
      { method: "PUT", path: "/api/v1/inventory/event/{id}/capacity", what: "Set an event's total capacity", role: "admin" },
    ],
    errorsTitle: "Error codes",
    errors: [
      { status: "400", code: "VALIDATION_FAILED", when: "Missing event, or 0 or more than 10 tickets" },
      { status: "404", code: "EVENT_NOT_FOUND · BOOKING_NOT_FOUND", when: "No such event, or not your booking" },
      { status: "409", code: "NOT_ENOUGH_TICKETS", when: "Fewer seats left than asked for" },
      { status: "409", code: "BOOKING_NOT_CANCELLABLE", when: "The booking isn't confirmed" },
      { status: "409", code: "EVENT_STARTED", when: "The event has started, so it can't be cancelled" },
      { status: "429", code: "RATE_LIMITED", when: "Over a limit; wait Retry-After seconds" },
      { status: "503", code: "INVENTORY_UNAVAILABLE", when: "Inventory can't be reached" },
    ],
  },
  stack: {
    title: "Built with",
    backend: "Backend",
    web: "This website",
  },
  tradeoffs: {
    title: "What could be better",
    items: [
      { title: "A short PENDING window", text: "A booking is accepted before its seats are reserved, so clients poll for the result. Usually well under a second." },
      { title: "One MySQL server", text: "Each service has its own schema and user, but they share one server. Production would split them." },
      { title: "Dead letters reject the booking", text: "An unreadable event is parked for a person to inspect; nothing replays it automatically." },
      { title: "Rate limits in memory", text: "Each gateway instance counts on its own. Several instances would need a shared store such as Redis." },
      { title: "Three traces per booking", text: "The outbox relays start new traces. Storing the trace id on the outbox row would join them." },
    ],
  },
};

export default en;
export type HoodContent = typeof en;
