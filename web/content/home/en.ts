const en = {
  meta: {
    title: "Perfora: tickets for concerts, sport and theatre",
    description:
      "Concerts, sport, theatre and festivals in Slovakia and Czechia. A demo ticket shop with a Java backend.",
  },
  hero: {
    kicker: "Season 2027 · Slovakia & Czechia",
    title: "Tickets for your next night out.",
    lead: "Concerts, matches, theatre and festivals at eleven venues from Bratislava to Ostrava. Pick an event and try booking a ticket.",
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
    lead: "Drag to see the next dates.",
    prev: "Previous events",
    next: "Next events",
    seeAll: "All events",
  },
  promise: {
    kicker: "Fair booking",
    title: "One seat, one ticket.",
    paragraphs: [
      "When a popular show goes on sale, a lot of people want the same seats at once. If a shop checks for free seats first and takes them later, two people can end up with the same one.",
      "Here both happen together. You get an answer right away, and a confirmation about a second later, once the seats are yours.",
    ],
    points: [
      { title: "No double booking", text: "Seats are taken only if there are enough left." },
      { title: "Ten tickets per booking", text: "Plenty for a group of friends, not much use to resellers." },
      { title: "Five bookings a minute", text: "So bots can't buy everything first." },
      { title: "You'll know if it sells out", text: "If someone gets the last seats before you, we tell you and you pay nothing." },
    ],
  },
  steps: {
    kicker: "How booking works",
    title: "Four steps to your ticket.",
    items: [
      { title: "Choose an event", text: "Filter by city, category or date. You can see the price and free seats on every card.", ticketKicker: "Step 1 · Choose", stamp: "" },
      { title: "Sign in", text: "One click and you are in as the demo customer. No password needed.", ticketKicker: "Step 2 · Demo customer", stamp: "" },
      { title: "Book up to ten", text: "Choose how many tickets you want. The booking shows as pending until the seats are taken.", ticketKicker: "Step 3 · Booked", stamp: "PENDING" },
      { title: "Your ticket arrives", text: "It shows up in My tickets in about a second.", ticketKicker: "Step 4 · Ticket", stamp: "CONFIRMED" },
    ],
  },
  venues: {
    kicker: "Venues",
    title: "Where the events are.",
    lead: "Open a venue to see what's on.",
    venue: "Venue",
    city: "City",
    capacity: "Capacity",
    upcoming: "Events",
    noEvents: "No events on sale here right now.",
    show: "Show events at",
  },
  reviews: {
    kicker: "Sample reviews",
    title: "What reviews could look like.",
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
    title: "Common questions.",
    items: [
      {
        q: "What happens if an event sells out while I'm booking?",
        a: "Your booking will show as \"sold out\" and you won't be charged. A booking is only confirmed once the seats are yours.",
      },
      {
        q: "Why can I only book ten tickets at a time?",
        a: "So one person can't buy a whole block. If you need more, just make another booking.",
      },
      {
        q: "Do I need an account?",
        a: "Only for booking. This demo has one shared customer, so you sign in with a button and no password. You can browse events without signing in.",
      },
      {
        q: "Can I get a refund?",
        a: "You never pay anything here, so there's nothing to refund. Cancelling a booking isn't built yet.",
      },
      {
        q: "Can I give my ticket to someone else?",
        a: "Not yet. Tickets stay with the customer who booked them.",
      },
      {
        q: "Are the venues accessible?",
        a: "The venues are real, but Perfora has no connection to them. Please ask the venue directly about access and wheelchair spaces.",
      },
      {
        q: "Is this a real ticket shop?",
        a: "No. Perfora is my portfolio project. The events are made up, you pay nothing and you get no real tickets.",
      },
    ],
  },
  help: {
    kicker: "Help desk",
    title: "Write to us.",
    lead: "Got a question about the site or the project? Use the form. Perfora is a demo, so messages are meant for the project's author.",
    hoursLabel: "Hours",
    responseLabel: "Response time",
  },
};

export default en;
export type HomeContent = typeof en;
