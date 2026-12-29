// Interface copy shared by many pages (header, footer, booking, consent). Long page copy lives in content/.
const en = {
  brand: {
    name: "Perfora",
    tagline: "Tickets for concerts, sport and theatre across Slovakia and Czechia.",
  },
  demo: {
    strip: "Demo project: no real tickets are sold.",
    dismiss: "Hide notice",
  },
  nav: {
    label: "Main",
    home: "Home",
    events: "Events",
    venues: "Venues",
    underTheHood: "Under the hood",
    help: "Help",
    myTickets: "My tickets",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    allEvents: "All events",
    allEventsBlurb: "Every date, every city",
    skipToContent: "Skip to content",
  },
  categories: {
    CONCERT: { title: "Concerts", blurb: "Stadiums, halls and late clubs" },
    SPORT: { title: "Sport", blurb: "Hockey, basketball, derby nights" },
    THEATRE: { title: "Theatre", blurb: "Drama, opera and dance" },
    FESTIVAL: { title: "Festivals", blurb: "Weekends outdoors, several stages" },
  },
  hood: {
    architecture: { title: "Architecture", blurb: "Gateway, three services, Kafka" },
    flow: { title: "Booking flow", blurb: "From click to confirmed seat" },
    security: { title: "Security", blurb: "Tokens, roles, rate limits" },
    api: { title: "API & errors", blurb: "Endpoints and error codes" },
  },
  language: {
    label: "Language",
  },
  social: {
    label: "Perfora on social media",
    instagram: "Instagram",
    facebook: "Facebook",
    tiktok: "TikTok",
    youtube: "YouTube",
    spotify: "Spotify",
    github: "Source code on GitHub",
  },
  footer: {
    summary:
      "A ticket shop that counts every seat exactly once. Built as a portfolio project on top of a Java microservice system.",
    contact: "Contact",
    explore: "Explore",
    categories: "Categories",
    underTheHood: "Under the hood",
    legal: "Legal",
    privacy: "Privacy policy",
    cookies: "Cookie policy",
    terms: "Terms of use",
    cookieSettings: "Cookie settings",
    sourceCode: "Source code",
    rights: "All rights reserved.",
  },
};

export default en;
export type Messages = typeof en;
