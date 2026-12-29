// Operator details and links. PLACEHOLDERS until the owner fills them in (see web/README.md, "Launch blockers").
export const site = {
  name: "Perfora",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  operator: {
    name: "[Operator name]",
    address: "[Street and number], [Postcode] [City], Slovakia",
    companyId: "[IČO]",
    email: "hello@perfora.example",
    phone: "+421 000 000 000",
  },
  helpDesk: {
    email: "help@perfora.example",
    hours: { en: "Mon–Fri, 9:00–17:00 CET", sk: "Po–Pi, 9:00–17:00 SEČ", cs: "Po–Pá, 9:00–17:00 SEČ" },
    responseTime: { en: "We answer within one working day.", sk: "Odpovedáme do jedného pracovného dňa.", cs: "Odpovídáme do jednoho pracovního dne." },
  },
  social: {
    instagram: "https://www.instagram.com/",
    facebook: "https://www.facebook.com/",
    tiktok: "https://www.tiktok.com/",
    youtube: "https://www.youtube.com/",
    spotify: "https://open.spotify.com/",
    github: "https://github.com/Juraj-Mader/TicketingSystem",
  },
  legalUpdated: "2026-12-29",
} as const;
