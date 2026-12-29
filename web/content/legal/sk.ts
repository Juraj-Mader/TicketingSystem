import type { LegalContent } from "./en";

const sk: LegalContent = {
  updated: "Naposledy aktualizované {date}",
  fictionalNote: "Perfora je vymyslená firma pre projekt do portfólia. Za túto stránku zodpovedá jej autor.",
  onThisPage: "Na tejto stránke",
  privacy: {
    title: "Ochrana osobných údajov",
    lead: "Aké osobné údaje táto stránka spracúva, prečo a čo od nás môžete žiadať.",
    sections: [
      {
        heading: "Kto je zodpovedný",
        body: [
          "Perfora nie je skutočná firma: vznikla pre projekt do portfólia. Za osobné údaje opísané v tomto dokumente zodpovedá autor projektu, {author}. Kvôli čomukoľvek v tomto dokumente mu napíšte cez kontaktný formulár na úvodnej stránke.",
        ],
      },
      {
        heading: "Čo zbierame a prečo",
        body: [
          "Kontaktný formulár: vaše meno, e-mail, tému a správu, aby sme vám mohli odpovedať. Právnym základom je váš súhlas a náš oprávnený záujem odpovedať (čl. 6 ods. 1 písm. a) a f) GDPR). Správy uchovávame najviac 12 mesiacov po skončení komunikácie, potom ich vymažeme.",
          "Ukážkové rezervácie: v režime ukážkových dát sú vaše rezervácie a ukážkové prihlásenie uložené len vo vašom prehliadači. Nikdy sa k nám nedostanú.",
          "Serverové logy: poskytovateľ hostingu zaznamenáva technické údaje ako IP adresu, čas a požadovanú stránku, aby stránka bežala bezpečne (oprávnený záujem). Poskytovateľ ich uchováva krátko.",
          "Analytika, len s vaším súhlasom: anonymné počty zobrazení stránok z Vercel Web Analytics, bez cookies a bez vášho profilu.",
          "Ochrana pred spamom: keď použijete kontaktný formulár, Cloudflare Turnstile spracuje technické údaje o vašom prehliadači, aby odlíšil ľudí od botov (oprávnený záujem).",
        ],
      },
      {
        heading: "Komu ich poskytujeme",
        body: [
          "Využívame týchto sprostredkovateľov: Vercel (hosting a analytika), Resend (doručenie správ z formulára e-mailom), Cloudflare (ochrana Turnstile) a len ak načítate mapu, OpenStreetMap Foundation. Ak údaje opúšťajú EÚ, chráni ich rámec ochrany údajov EÚ – USA alebo štandardné zmluvné doložky.",
          "Osobné údaje nepredávame a nerobíme o vás automatizované rozhodnutia.",
        ],
      },
      {
        heading: "Vaše práva",
        body: [
          "Môžete žiadať prístup k údajom, ich opravu alebo vymazanie, obmedzenie spracúvania, prenosnosť a môžete namietať proti spracúvaniu na základe oprávneného záujmu. Súhlas môžete kedykoľvek odvolať, pri cookies cez Nastavenia cookies v pätičke.",
          "Napíšte cez kontaktný formulár na úvodnej stránke. Sťažnosť môžete podať aj Úradu na ochranu osobných údajov SR alebo úradu vo svojej krajine.",
        ],
      },
      {
        heading: "Zmeny",
        body: ["Ak sa tento dokument zmení, nová verzia sa objaví na tejto stránke s novým dátumom."],
      },
    ],
  },
  cookies: {
    title: "Zásady cookies",
    lead: "Všetko, čo táto stránka ukladá vo vašom prehliadači alebo načítava od iných, a ako zmeniť svoju voľbu.",
    sections: [
      {
        heading: "Ako používame úložisko",
        body: [
          "Nevyhnutné úložisko je vždy zapnuté: bez neho si stránka nezapamätá váš jazyk, vaše voľby ani ukážkové rezervácie. Všetko ostatné čaká na váš súhlas.",
          "Analytika (Vercel Web Analytics) nenastavuje žiadne cookies. Externé médiá (mapy OpenStreetMap) sa načítajú, až keď ich povolíte alebo stlačíte Načítať mapu.",
        ],
      },
      {
        heading: "Zmena voľby",
        body: [
          "Nastavenia cookies otvoríte kedykoľvek, tu alebo v pätičke. Cookies a úložisko tejto stránky môžete vymazať aj v nastaveniach prehliadača; lišta sa potom spýta znova.",
        ],
      },
    ],
    tableTitle: "Čo sa ukladá",
    openSettings: "Otvoriť nastavenia cookies",
  },
  terms: {
    title: "Podmienky používania",
    lead: "Stručne: toto je ukážka do portfólia. Nič tu nie je na predaj.",
    sections: [
      {
        heading: "Ukážka, nie obchod",
        body: [
          "Perfora je projekt do portfólia, ktorý predvádza backend predaja vstupeniek v Jave. Nepredávame skutočné vstupenky ani neprijímame platby. Rezervácie tu nemajú žiadnu hodnotu a neoprávňujú na vstup nikam.",
          "Podujatia sú vymyslené. Miesta konania sú skutočné, slúžia len ako realistické príklady a s projektom nemajú nič spoločné.",
        ],
      },
      {
        heading: "Používanie stránky",
        body: [
          "Nesnažte sa prosím stránku narušiť, obchádzať jej limity ani posielať automatizovanú prevádzku, ktorá jej škodí. Limity rezervácií a formulára udržujú ukážku použiteľnú pre všetkých.",
        ],
      },
      {
        heading: "Kód a obsah",
        body: [
          "Zdrojový kód je na GitHube. Nemá open-source licenciu, preto sa pred jeho použitím opýtajte. Texty a dizajn tejto stránky patria autorovi projektu.",
        ],
      },
      {
        heading: "Zodpovednosť",
        body: ["Stránka je poskytovaná tak, ako je, bez záruky dostupnosti či presnosti. Nič tu nie je rada ani ponuka."],
      },
      {
        heading: "Kontakt a právo",
        body: ["Otázky posielajte cez kontaktný formulár na úvodnej stránke. Tieto podmienky sa riadia slovenským právom."],
      },
    ],
  },
  notFound: {
    title: "Táto vstupenka sa nedá načítať.",
    text: "Stránka, ktorú hľadáte, neexistuje alebo je odkaz roztrhnutý. Skúste zoznam podujatí alebo sa vráťte domov.",
    home: "Späť domov",
    events: "Všetky podujatia",
    code: "404 · NENÁJDENÉ",
  },
};

export default sk;
