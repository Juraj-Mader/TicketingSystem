// Legal pages. {author} comes from content/site.ts.
const en = {
  updated: "Last updated {date}",
  fictionalNote: "Perfora is a fictional company invented for a portfolio project. The person responsible for this site is its author.",
  onThisPage: "On this page",
  privacy: {
    title: "Privacy policy",
    lead: "What personal data this site handles, why, and what you can ask us to do with it.",
    sections: [
      {
        heading: "Who is responsible",
        body: [
          "Perfora is not a real company: it was invented for a portfolio project. The person responsible for the personal data described here is the project's author, {author}. You can reach them about anything in this policy through the contact form on the home page.",
        ],
      },
      {
        heading: "What we collect and why",
        body: [
          "Contact form: your name, email address, topic and message, so we can answer you. The legal basis is your consent and our legitimate interest in replying (GDPR Art. 6(1)(a) and (f)). We keep messages for up to 12 months after the conversation ends, then delete them.",
          "Demo bookings: in sample-data mode your bookings and the demo sign-in are stored only in your own browser. They never reach us.",
          "Server logs: our hosting provider records technical data such as IP address, time and requested page to keep the site secure and running (legitimate interest). These logs are kept for a short time by the provider.",
          "Analytics, only with your consent: anonymous page-view counts from Vercel Web Analytics, without cookies and without a profile of you.",
          "Spam protection: when you use the contact form, Cloudflare Turnstile processes technical data about your browser to tell people from bots (legitimate interest).",
        ],
      },
      {
        heading: "Who receives it",
        body: [
          "We use these processors: Vercel (hosting and analytics), Resend (delivering contact messages by email), Cloudflare (Turnstile spam protection) and, only if you load a map, the OpenStreetMap Foundation. Where data leaves the EU, it is protected by the EU–US Data Privacy Framework or standard contractual clauses.",
          "We do not sell personal data and we make no automated decisions about you.",
        ],
      },
      {
        heading: "Your rights",
        body: [
          "You can ask for access to your data, its correction or deletion, restriction of processing, data portability, and you can object to processing based on legitimate interest. Consent can be withdrawn at any time, for cookies through Cookie settings in the footer.",
          "Write through the contact form on the home page. You can also complain to the Slovak Office for Personal Data Protection (Úrad na ochranu osobných údajov SR) or the authority in your own country.",
        ],
      },
      {
        heading: "Changes",
        body: ["If this policy changes, the new version appears on this page with a new date."],
      },
    ],
  },
  cookies: {
    title: "Cookie policy",
    lead: "Everything this site stores in your browser or loads from others, and how to change your choice.",
    sections: [
      {
        heading: "How we use storage",
        body: [
          "Strictly necessary storage is always on: without it the site can't remember your language, your choices or your demo bookings. Everything else waits for your consent.",
          "Analytics (Vercel Web Analytics) sets no cookies. External media (OpenStreetMap maps) is loaded only when you allow it or press Load map.",
        ],
      },
      {
        heading: "Changing your choice",
        body: [
          "Open Cookie settings at any time, here or in the footer. You can also delete this site's cookies and storage in your browser's settings; the banner then asks again.",
        ],
      },
    ],
    tableTitle: "What is stored",
    openSettings: "Open cookie settings",
  },
  terms: {
    title: "Terms of use",
    lead: "The short version: this is a portfolio demo. Nothing here is for sale.",
    sections: [
      {
        heading: "A demo, not a shop",
        body: [
          "Perfora is a portfolio project that shows a Java ticketing backend. No real tickets are sold and no payments are taken. Bookings made here have no value and give no right to attend anything.",
          "The events are invented. The venues are real places, used only as realistic examples; they have no connection to this project.",
        ],
      },
      {
        heading: "Using the site",
        body: [
          "Please don't try to disrupt the site, get around its limits or send automated traffic that harms it. Booking and contact limits exist to keep the demo usable for everyone.",
        ],
      },
      {
        heading: "Code and content",
        body: [
          "The source code is on GitHub. It has no open-source licence, so please ask before you reuse it. Texts and design on this site belong to the project's author.",
        ],
      },
      {
        heading: "Liability",
        body: [
          "The site is provided as it is, without guarantees of availability or accuracy. Nothing here is advice or an offer.",
        ],
      },
      {
        heading: "Contact and law",
        body: ["Questions go through the contact form on the home page. These terms are governed by Slovak law."],
      },
    ],
  },
  notFound: {
    title: "This ticket doesn't scan.",
    text: "The page you were looking for doesn't exist, or the link is torn. Try the events list or go back home.",
    home: "Back home",
    events: "See all events",
    code: "404 · NOT FOUND",
  },
};

export default en;
export type LegalContent = typeof en;
