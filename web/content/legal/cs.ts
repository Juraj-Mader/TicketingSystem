import type { LegalContent } from "./en";

const cs: LegalContent = {
  updated: "Naposledy aktualizováno {date}",
  fictionalNote: "Perfora je vymyšlená firma pro projekt do portfolia. Za tuto stránku odpovídá její autor.",
  onThisPage: "Na této stránce",
  privacy: {
    title: "Ochrana osobních údajů",
    lead: "Jaké osobní údaje tato stránka zpracovává, proč a co po nás můžete žádat.",
    sections: [
      {
        heading: "Kdo je odpovědný",
        body: [
          "Perfora není skutečná firma: vznikla pro projekt do portfolia. Za osobní údaje popsané v tomto dokumentu odpovídá autor projektu, {author}. Kvůli čemukoli v tomto dokumentu mu napište přes kontaktní formulář na úvodní stránce.",
        ],
      },
      {
        heading: "Co sbíráme a proč",
        body: [
          "Kontaktní formulář: vaše jméno, e-mail, téma a zprávu, abychom vám mohli odpovědět. Právním základem je váš souhlas a náš oprávněný zájem odpovědět (čl. 6 odst. 1 písm. a) a f) GDPR). Zprávy uchováváme nejvýše 12 měsíců po skončení komunikace, potom je smažeme.",
          "Ukázkové rezervace: v režimu ukázkových dat jsou vaše rezervace a ukázkové přihlášení uložené jen ve vašem prohlížeči. Nikdy se k nám nedostanou.",
          "Serverové logy: poskytovatel hostingu zaznamenává technické údaje jako IP adresu, čas a požadovanou stránku, aby stránka běžela bezpečně (oprávněný zájem). Poskytovatel je uchovává krátce.",
          "Analytika, jen s vaším souhlasem: anonymní počty zobrazení stránek z Vercel Web Analytics, bez cookies a bez vašeho profilu.",
          "Ochrana před spamem: když použijete kontaktní formulář, Cloudflare Turnstile zpracuje technické údaje o vašem prohlížeči, aby odlišil lidi od botů (oprávněný zájem).",
        ],
      },
      {
        heading: "Komu je předáváme",
        body: [
          "Využíváme tyto zpracovatele: Vercel (hosting a analytika), Resend (doručení zpráv z formuláře e-mailem), Cloudflare (ochrana Turnstile) a jen pokud načtete mapu, OpenStreetMap Foundation. Pokud údaje opouštějí EU, chrání je rámec ochrany údajů EU – USA nebo standardní smluvní doložky.",
          "Osobní údaje neprodáváme a neděláme o vás automatizovaná rozhodnutí.",
        ],
      },
      {
        heading: "Vaše práva",
        body: [
          "Můžete žádat přístup k údajům, jejich opravu nebo výmaz, omezení zpracování, přenositelnost a můžete vznést námitku proti zpracování na základě oprávněného zájmu. Souhlas můžete kdykoli odvolat, u cookies přes Nastavení cookies v patičce.",
          "Napište přes kontaktní formulář na úvodní stránce. Stížnost můžete podat také slovenskému Úradu na ochranu osobných údajov SR nebo českému Úřadu pro ochranu osobních údajů.",
        ],
      },
      {
        heading: "Změny",
        body: ["Pokud se tento dokument změní, nová verze se objeví na této stránce s novým datem."],
      },
    ],
  },
  cookies: {
    title: "Zásady cookies",
    lead: "Všechno, co tato stránka ukládá ve vašem prohlížeči nebo načítá od jiných, a jak změnit svou volbu.",
    sections: [
      {
        heading: "Jak používáme úložiště",
        body: [
          "Nezbytné úložiště je vždy zapnuté: bez něj si stránka nezapamatuje váš jazyk, vaše volby ani ukázkové rezervace. Všechno ostatní čeká na váš souhlas.",
          "Analytika (Vercel Web Analytics) nenastavuje žádné cookies. Externí média (mapy OpenStreetMap) se načtou, až když je povolíte nebo stisknete Načíst mapu.",
        ],
      },
      {
        heading: "Změna volby",
        body: [
          "Nastavení cookies otevřete kdykoli, tady nebo v patičce. Cookies a úložiště této stránky můžete smazat i v nastavení prohlížeče; lišta se pak zeptá znovu.",
        ],
      },
    ],
    tableTitle: "Co se ukládá",
    openSettings: "Otevřít nastavení cookies",
  },
  terms: {
    title: "Podmínky užívání",
    lead: "Stručně: tohle je ukázka do portfolia. Nic tu není na prodej.",
    sections: [
      {
        heading: "Ukázka, ne obchod",
        body: [
          "Perfora je projekt do portfolia, který předvádí backend prodeje vstupenek v Javě. Neprodáváme skutečné vstupenky ani nepřijímáme platby. Rezervace tu nemají žádnou hodnotu a neopravňují ke vstupu nikam.",
          "Akce jsou vymyšlené. Místa konání jsou skutečná, slouží jen jako realistické příklady a s projektem nemají nic společného.",
        ],
      },
      {
        heading: "Používání stránky",
        body: [
          "Nesnažte se prosím stránku narušit, obcházet její limity ani posílat automatizovaný provoz, který jí škodí. Limity rezervací a formuláře udržují ukázku použitelnou pro všechny.",
        ],
      },
      {
        heading: "Kód a obsah",
        body: [
          "Zdrojový kód je na GitHubu. Nemá open-source licenci, proto se před jeho použitím zeptejte. Texty a design této stránky patří autorovi projektu.",
        ],
      },
      {
        heading: "Odpovědnost",
        body: ["Stránka je poskytována tak, jak je, bez záruky dostupnosti či přesnosti. Nic tu není rada ani nabídka."],
      },
      {
        heading: "Kontakt a právo",
        body: ["Dotazy posílejte přes kontaktní formulář na úvodní stránce. Tyto podmínky se řídí slovenským právem."],
      },
    ],
  },
  notFound: {
    title: "Tahle vstupenka nejde načíst.",
    text: "Stránka, kterou hledáte, neexistuje nebo je odkaz roztržený. Zkuste seznam akcí nebo se vraťte domů.",
    home: "Zpět domů",
    events: "Všechny akce",
    code: "404 · NENALEZENO",
  },
};

export default cs;
