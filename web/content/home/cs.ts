import type { HomeContent } from "./en";

const cs: HomeContent = {
  meta: {
    title: "Perfora: vstupenky na koncerty, sport a divadlo",
    description:
      "Koncerty, sport, divadlo a festivaly na Slovensku a v Česku. Ukázkový prodej vstupenek s backendem v Javě.",
  },
  hero: {
    kicker: "Sezóna 2027 · Slovensko a Česko",
    title: "Kam vyrazíte příště?",
    lead: "Koncerty, zápasy, divadlo a festivaly na jedenácti místech od Bratislavy po Ostravu. Vyberte si akci a zkuste si rezervovat vstupenku.",
    primary: "Procházet akce",
    secondary: "Jak to funguje",
    nextEvent: "Nejbližší",
    seatsLeft: "volných míst",
    cap: "Nejvýš 10 vstupenek na rezervaci",
    cities: "6 měst na Slovensku a v Česku",
  },
  rail: {
    kicker: "Brzy",
    title: "Právě v prodeji",
    lead: "Potáhněte a podívejte se na nejbližší termíny.",
    prev: "Předchozí akce",
    next: "Další akce",
    seeAll: "Všechny akce",
  },
  promise: {
    kicker: "Férová rezervace",
    title: "Jedno místo, jedna vstupenka.",
    paragraphs: [
      "Když začne prodej oblíbeného koncertu, o stejná místa má najednou zájem spousta lidí. Pokud obchod nejdřív ověří volná místa a zabere je až potom, stejné místo si můžou koupit dva lidé.",
      "Tady se obojí stane najednou. Odpověď dostanete hned a potvrzení asi za sekundu, až budou místa vaše.",
    ],
    points: [
      { title: "Žádné dvojí rezervace", text: "Místa se zaberou, jen když jich zbývá dost." },
      { title: "Deset vstupenek na rezervaci", text: "Partě přátel to stačí, překupníkům ne." },
      { title: "Pět rezervací za minutu", text: "Aby boti nevykoupili všechno jako první." },
      { title: "Dozvíte se, že je vyprodáno", text: "Pokud vás někdo o poslední místa předběhne, řekneme vám to a nic neplatíte." },
    ],
  },
  steps: {
    kicker: "Jak probíhá rezervace",
    title: "Vstupenka ve čtyřech krocích.",
    items: [
      { title: "Vyberte si akci", text: "Filtrujte podle města, kategorie nebo data. Cenu a volná místa vidíte u každé akce.", ticketKicker: "Krok 1 · Výběr", stamp: "" },
      { title: "Přihlaste se", text: "Stačí jedno kliknutí a jste uvnitř jako ukázkový zákazník. Heslo nepotřebujete.", ticketKicker: "Krok 2 · Ukázkový zákazník", stamp: "" },
      { title: "Rezervujte až deset", text: "Vyberte si počet vstupenek. Než se místa obsadí, rezervace čeká na potvrzení.", ticketKicker: "Krok 3 · Rezervováno", stamp: "ČEKÁ" },
      { title: "Přijde vstupenka", text: "Asi za sekundu ji najdete v Mých vstupenkách.", ticketKicker: "Krok 4 · Vstupenka", stamp: "POTVRZENO" },
    ],
  },
  venues: {
    kicker: "Místa",
    title: "Kde se akce konají.",
    lead: "Klikněte na místo a podívejte se na program.",
    venue: "Místo",
    city: "Město",
    capacity: "Kapacita",
    upcoming: "Akce",
    noEvents: "Tady teď není v prodeji žádná akce.",
    show: "Zobrazit akce:",
  },
  reviews: {
    kicker: "Ukázkové recenze",
    title: "Takhle by mohly vypadat recenze.",
    prev: "Předchozí recenze",
    next: "Další recenze",
    goTo: "Přejít na recenzi",
    rating: "z 5",
    items: [
      { quote: "Dvě vstupenky na derby za méně než minutu. Počet míst klesal, zatímco jsem se díval.", name: "Marek", city: "Košice", rating: 5 },
      { quote: "Líbilo se mi, že mi hned řekli, že je vyprodáno, místo aby mi vzali peníze.", name: "Tereza", city: "Brno", rating: 5 },
      { quote: "Čisté, rychlé, žádné odpočítávání, které na mě křičí. Víc obchodů by mělo vypadat takhle.", name: "Lukáš", city: "Praha", rating: 4 },
      { quote: "Rezervovala jsem pro celý sbor, deset míst najednou. Ten limit dává smysl.", name: "Zuzana", city: "Bratislava", rating: 5 },
      { quote: "Otevřel jsem to v tramvaji na mobilu a festival jsem měl dřív, než jsem vystupoval.", name: "Ondřej", city: "Ostrava", rating: 4 },
      { quote: "Vstupenka, která se sama vytiskne na obrazovku, je pěkný detail.", name: "Petra", city: "Trenčín", rating: 5 },
    ],
  },
  faq: {
    kicker: "Časté dotazy",
    title: "Na co se lidé ptají.",
    items: [
      {
        q: "Co když se akce vyprodá během mé rezervace?",
        a: "U rezervace uvidíte „vyprodáno“ a nic neplatíte. Rezervaci potvrdíme až ve chvíli, kdy jsou místa vaše.",
      },
      {
        q: "Proč můžu rezervovat jen deset vstupenek najednou?",
        a: "Aby jeden člověk nevykoupil celý sektor. Pokud potřebujete víc, udělejte další rezervaci.",
      },
      {
        q: "Potřebuju účet?",
        a: "Jen k rezervaci. Ukázka má jednoho společného zákazníka, takže se přihlásíte jedním tlačítkem a bez hesla. Akce si prohlédnete i bez přihlášení.",
      },
      {
        q: "Můžu dostat peníze zpátky?",
        a: "Nic tu neplatíte, takže není co vracet. Rezervaci zatím nejde zrušit.",
      },
      {
        q: "Můžu vstupenku dát někomu jinému?",
        a: "Zatím ne. Vstupenky zůstávají zákazníkovi, který je rezervoval.",
      },
      {
        q: "Jsou místa bezbariérová?",
        a: "Místa jsou skutečná, ale Perfora s nimi nemá nic společného. Na bezbariérový vstup a místa pro vozíčkáře se zeptejte přímo provozovatele.",
      },
      {
        q: "Je to skutečný prodej vstupenek?",
        a: "Ne. Perfora je můj portfoliový projekt. Akce jsou vymyšlené, nic neplatíte a skutečnou vstupenku nedostanete.",
      },
    ],
  },
  help: {
    kicker: "Podpora",
    title: "Napište nám.",
    lead: "Máte dotaz k webu nebo k projektu? Použijte formulář. Perfora je ukázka, zprávy jsou tedy určené autorovi projektu.",
    hoursLabel: "Hodiny",
    responseLabel: "Doba odpovědi",
  },
};

export default cs;
