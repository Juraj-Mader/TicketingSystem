const en = {
  meta: {
    title: "Perfora: tickets for concerts, sport and theatre",
    description:
      "Concerts, sport, theatre and festivals in Slovakia and Czechia. A demo ticket shop with a Java backend.",
  },
  hero: {
    title: "Tickets for your next night out",
  },
  faq: {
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
        q: "Can I cancel a booking?",
        a: "Yes, until the event starts. Open My tickets and choose Cancel booking, and the seats go back on sale. You never pay anything here, so there's nothing to refund.",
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
    title: "Write to us",
    lead: "Got a question about the site or the project? Use the form. Perfora is a demo, so messages are meant for the project's author.",
  },
};

export default en;
export type HomeContent = typeof en;
