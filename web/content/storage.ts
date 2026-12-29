import type { Locale } from "@/lib/i18n";

// Everything this site stores in the browser or loads from others, by consent category.
// Shown in the cookie preferences and on the cookie policy page.
export type StorageCategory = "necessary" | "analytics" | "media";

interface StorageRow {
  name: string;
  provider: string;
  kind: "cookie" | "localStorage" | "sessionStorage" | "service";
  purpose: Record<Locale, string>;
  duration: Record<Locale, string>;
}

export const storage: Record<StorageCategory, StorageRow[]> = {
  necessary: [
    {
      name: "perfora_consent",
      provider: "Perfora",
      kind: "cookie",
      purpose: { en: "Remembers your cookie choices.", sk: "Pamätá si vaše voľby cookies.", cs: "Pamatuje si vaše volby cookies." },
      duration: { en: "180 days", sk: "180 dní", cs: "180 dní" },
    },
    {
      name: "NEXT_LOCALE",
      provider: "Perfora",
      kind: "cookie",
      purpose: { en: "Remembers the language you picked.", sk: "Pamätá si zvolený jazyk.", cs: "Pamatuje si zvolený jazyk." },
      duration: { en: "1 year", sk: "1 rok", cs: "1 rok" },
    },
    {
      name: "perfora_demo_v1",
      provider: "Perfora",
      kind: "localStorage",
      purpose: {
        en: "Your demo bookings and the seat counts they change.",
        sk: "Vaše ukážkové rezervácie a počty miest, ktoré menia.",
        cs: "Vaše ukázkové rezervace a počty míst, které mění.",
      },
      duration: { en: "Until you reset the demo or clear site data", sk: "Kým ukážku neobnovíte alebo nevymažete údaje stránky", cs: "Dokud ukázku neobnovíte nebo nesmažete data stránky" },
    },
    {
      name: "perfora_demo_session",
      provider: "Perfora",
      kind: "sessionStorage",
      purpose: { en: "The demo sign-in.", sk: "Ukážkové prihlásenie.", cs: "Ukázkové přihlášení." },
      duration: { en: "Until you close the tab", sk: "Kým nezatvoríte kartu", cs: "Dokud nezavřete kartu" },
    },
    {
      name: "perfora_demo_strip_hidden",
      provider: "Perfora",
      kind: "sessionStorage",
      purpose: { en: "Hides the demo notice after you close it.", sk: "Skryje upozornenie na ukážku, keď ho zavriete.", cs: "Skryje upozornění na ukázku, když ho zavřete." },
      duration: { en: "Until you close the tab", sk: "Kým nezatvoríte kartu", cs: "Dokud nezavřete kartu" },
    },
    {
      name: "Cloudflare Turnstile",
      provider: "Cloudflare",
      kind: "service",
      purpose: {
        en: "Tells people from bots on the contact form.",
        sk: "Odlíši ľudí od botov vo formulári.",
        cs: "Odliší lidi od botů ve formuláři.",
      },
      duration: { en: "While you use the form", sk: "Počas používania formulára", cs: "Během používání formuláře" },
    },
  ],
  analytics: [
    {
      name: "Vercel Web Analytics",
      provider: "Vercel",
      kind: "service",
      purpose: {
        en: "Counts page views without cookies and without identifying you.",
        sk: "Počíta zobrazenia stránok bez cookies a bez toho, aby vás identifikovala.",
        cs: "Počítá zobrazení stránek bez cookies a bez toho, aby vás identifikovala.",
      },
      duration: { en: "Nothing is stored on your device", sk: "Na vašom zariadení sa nič neukladá", cs: "Na vašem zařízení se nic neukládá" },
    },
  ],
  media: [
    {
      name: "OpenStreetMap",
      provider: "OpenStreetMap Foundation",
      kind: "service",
      purpose: {
        en: "Venue maps. Loading one sends your IP address to OpenStreetMap.",
        sk: "Mapy miest konania. Načítanie mapy pošle vašu IP adresu OpenStreetMap.",
        cs: "Mapy míst konání. Načtení mapy pošle vaši IP adresu OpenStreetMap.",
      },
      duration: { en: "Set by OpenStreetMap", sk: "Určuje OpenStreetMap", cs: "Určuje OpenStreetMap" },
    },
  ],
};
