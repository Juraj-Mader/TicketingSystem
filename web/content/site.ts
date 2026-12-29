// The shop's details and links. Perfora is a fictional company invented for this portfolio project: the
// legal pages name the project's author as the person responsible, and the contact form reaches them.
export const site = {
  name: "Perfora",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  operator: {
    // The real person behind the fictional shop, named on the legal pages
    author: "github.com/Juraj-Mader",
  },
  helpDesk: {
    hours: { en: "Mon–Fri, 9:00–17:00 CET", sk: "Po–Pi, 9:00–17:00 SEČ", cs: "Po–Pá, 9:00–17:00 SEČ" },
    responseTime: { en: "We answer within one working day.", sk: "Odpovedáme do jedného pracovného dňa.", cs: "Odpovídáme do jednoho pracovního dne." },
  },
  social: {
    github: "https://github.com/Juraj-Mader/TicketingSystem",
  },
  legalUpdated: "2026-12-29",
} as const;
