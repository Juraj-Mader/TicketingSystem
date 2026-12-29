const en = {
  meta: {
    title: "Perfora: tickets counted exactly once",
    description:
      "Concerts, sport, theatre and festivals across Slovakia and Czechia. A ticket shop that never sells the same seat twice, built on a Java microservice system.",
  },
  hero: {
    kicker: "Season 2027 · Slovakia & Czechia",
    title: "Your seat, counted exactly once.",
    lead: "Concerts, matches, theatre and festivals in eleven venues from Bratislava to Ostrava. Every booking takes its seats in one step, so two people can never buy the same last ticket.",
    primary: "Browse events",
    secondary: "How it works",
    nextEvent: "Next up",
    seatsLeft: "seats left",
    cap: "Up to 10 tickets per booking",
    cities: "6 cities in SK & CZ",
  },
  rail: {
    kicker: "Coming up",
    title: "On sale now",
    lead: "Drag through the next dates. Seat counts are live.",
    prev: "Previous events",
    next: "Next events",
    seeAll: "All events",
  },
  promise: {
    kicker: "The promise",
    title: "We never sell a seat twice.",
    paragraphs: [
      "Overselling happens when a shop checks that seats are free and only later takes them away. Between the check and the taking, someone else can buy the same seats. On a busy on-sale morning that gap is enough.",
      "Perfora takes the seats in a single step: the count goes down only if enough seats are left, and that decision is made in one place. Your booking is answered straight away, then confirmed a moment later when the seats are really yours.",
    ],
    points: [
      { title: "One step, one count", text: "The seat count drops in a single database update, so it can never go below zero." },
      { title: "Ten tickets per booking", text: "Enough for a group of friends, not enough for a reseller's spreadsheet." },
      { title: "A fair pace", text: "Five bookings a minute per customer, so scripts can't crowd out people." },
      { title: "Honest when it sells out", text: "If the last seats go while your booking is on its way, you're told it sold out. You're never charged for a seat you don't get." },
    ],
  },
  steps: {
    kicker: "How booking works",
    title: "From click to ticket in four steps.",
    items: [
      { title: "Choose an event", text: "Filter by city, category or date. Every card shows the price and how many seats are left right now.", ticketKicker: "Step 1 · Choose", stamp: "" },
      { title: "Sign in", text: "One click as the demo customer. In the real system this is a Keycloak account with its own password and brute-force protection.", ticketKicker: "Step 2 · Demo customer", stamp: "" },
      { title: "Book up to ten", text: "Your booking is accepted at once and shows as pending, while the order service takes the seats in the background.", ticketKicker: "Step 3 · Booked", stamp: "PENDING" },
      { title: "Your ticket arrives", text: "About a second later it's confirmed and waiting in My tickets. If the event sold out in the meantime, it says so instead.", ticketKicker: "Step 4 · Ticket", stamp: "CONFIRMED" },
    ],
  },
  venues: {
    kicker: "Venues",
    title: "Eleven venues, two countries.",
    lead: "From a national stadium to a 900-seat theatre. Open a row to see what's on.",
    venue: "Venue",
    city: "City",
    capacity: "Capacity",
    upcoming: "Events",
    noEvents: "No events on sale here right now.",
    show: "Show events at",
  },
  reviews: {
    kicker: "Fans say",
    title: "Small print, good reviews.",
    prev: "Previous review",
    next: "Next review",
    goTo: "Go to review",
    rating: "out of 5",
    items: [
      { quote: "Got two tickets for the derby in under a minute. The seat count dropped while I watched.", name: "Marek", city: "Košice", rating: 5 },
      { quote: "I liked that it told me straight away the show was sold out instead of taking my money.", name: "Tereza", city: "Brno", rating: 5 },
      { quote: "Clean, quick, no countdown timers shouting at me. More shops should look like this.", name: "Lukáš", city: "Praha", rating: 4 },
      { quote: "Booked for my whole choir, ten seats in one go. The limit makes sense.", name: "Zuzana", city: "Bratislava", rating: 5 },
      { quote: "Opened it on my phone on the tram and booked the festival before my stop.", name: "Ondřej", city: "Ostrava", rating: 4 },
      { quote: "The ticket that prints itself onto the screen is a nice touch.", name: "Petra", city: "Trenčín", rating: 5 },
    ],
  },
  faq: {
    kicker: "FAQ",
    title: "Questions, answered.",
    items: [
      {
        q: "What happens if an event sells out while I'm booking?",
        a: "Your booking is accepted first and confirmed a moment later, once the seats are really taken. If someone else got the last seats in between, your booking shows as \"sold out\" and nothing is charged. You'll never end up with a ticket for a seat that doesn't exist.",
      },
      {
        q: "Why can I only book ten tickets at a time?",
        a: "Ten covers almost every group of friends, family or club outing, and it stops a single buyer from taking a whole block of seats. You can make another booking for more, up to five bookings a minute.",
      },
      {
        q: "Do I need an account?",
        a: "You need to be signed in to book, so your tickets are kept under your name. On this demo site there is one demo customer and signing in is a single button: there is no password to enter. Browsing events needs no account at all.",
      },
      {
        q: "Can I get a refund?",
        a: "Cancellations and refunds aren't built yet, in this demo or in the backend behind it. In a live shop the organiser's refund rules would apply, and a cancellation would put the seats back on sale.",
      },
      {
        q: "Can I give my ticket to someone else?",
        a: "Not yet. Tickets belong to the customer who booked them. Transfers are on the roadmap, together with cancellations.",
      },
      {
        q: "Are the venues accessible?",
        a: "All eleven venues have step-free entrances and wheelchair spaces, but the number of spaces differs. For an accessible seat, write to the help desk before you book and we'll check with the venue.",
      },
      {
        q: "Is this a real ticket shop?",
        a: "No. Perfora is a portfolio project. The events are invented, no money changes hands and no real tickets are issued. The booking rules, error messages and limits are the same as in the Java system it demonstrates.",
      },
    ],
  },
  help: {
    kicker: "Help desk",
    title: "Talk to a person.",
    lead: "Questions about a booking, accessibility or working with us: write and someone will answer. This is a demo, so messages go to the project's owner.",
    emailLabel: "Email",
    hoursLabel: "Hours",
    responseLabel: "Response time",
  },
};

export default en;
export type HomeContent = typeof en;
