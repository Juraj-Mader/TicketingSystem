import type { HomeContent } from "./en";

const cs: HomeContent = {
  meta: {
    title: "Perfora: vstupenky započítané právě jednou",
    description:
      "Koncerty, sport, divadlo a festivaly na Slovensku a v Česku. Prodej vstupenek, který nikdy neprodá totéž místo dvakrát, postavený na mikroslužbách v Javě.",
  },
  hero: {
    kicker: "Sezóna 2027 · Slovensko a Česko",
    title: "Vaše místo, započítané právě jednou.",
    lead: "Koncerty, zápasy, divadlo a festivaly v jedenácti místech od Bratislavy po Ostravu. Každá rezervace si místa vezme jedním krokem, takže tutéž poslední vstupenku nikdy nekoupí dva lidé.",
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
    lead: "Potáhněte a projděte nejbližší termíny. Počty míst jsou aktuální.",
    prev: "Předchozí akce",
    next: "Další akce",
    seeAll: "Všechny akce",
  },
  promise: {
    kicker: "Slib",
    title: "Žádné místo neprodáme dvakrát.",
    paragraphs: [
      "K prodeji navíc dochází, když obchod nejdřív ověří, že jsou místa volná, a teprve potom je zabere. Mezi ověřením a zabráním může stejná místa koupit někdo jiný. Při rušném spuštění prodeje ta mezera stačí.",
      "Perfora si místa bere jedním krokem: počet klesne, jen když zbývá dost míst, a toto rozhodnutí padne na jednom místě. Na rezervaci dostanete odpověď hned a o chvilku později potvrzení, když jsou místa opravdu vaše.",
    ],
    points: [
      { title: "Jeden krok, jeden počet", text: "Počet míst klesne v jediné aktualizaci databáze, takže nikdy nespadne pod nulu." },
      { title: "Deset vstupenek na rezervaci", text: "Dost pro partu přátel, málo pro tabulku překupníka." },
      { title: "Férové tempo", text: "Pět rezervací za minutu na zákazníka, aby skripty nevytlačily lidi." },
      { title: "Upřímně, když je vyprodáno", text: "Když poslední místa zmizí, zatímco je vaše rezervace na cestě, dozvíte se, že je vyprodáno. Nikdy nezaplatíte za místo, které nedostanete." },
    ],
  },
  steps: {
    kicker: "Jak probíhá rezervace",
    title: "Od kliknutí ke vstupence ve čtyřech krocích.",
    items: [
      { title: "Vyberte si akci", text: "Filtrujte podle města, kategorie nebo data. Každá karta ukazuje cenu a kolik míst zbývá právě teď.", ticketKicker: "Krok 1 · Výběr", stamp: "" },
      { title: "Přihlaste se", text: "Jedním kliknutím jako ukázkový zákazník. Ve skutečném systému je to účet v Keycloaku s vlastním heslem a ochranou proti hádání hesel.", ticketKicker: "Krok 2 · Ukázkový zákazník", stamp: "" },
      { title: "Rezervujte až deset", text: "Rezervace je přijatá hned a ukazuje se jako čekající, zatímco služba objednávek na pozadí zabírá místa.", ticketKicker: "Krok 3 · Rezervováno", stamp: "ČEKÁ" },
      { title: "Přijde vstupenka", text: "Asi za sekundu je potvrzená a čeká v Mých vstupenkách. Pokud se mezitím vyprodalo, řekne vám to.", ticketKicker: "Krok 4 · Vstupenka", stamp: "POTVRZENO" },
    ],
  },
  venues: {
    kicker: "Místa",
    title: "Jedenáct míst, dvě země.",
    lead: "Od národního stadionu po divadlo s 900 místy. Otevřete řádek a podívejte se na program.",
    venue: "Místo",
    city: "Město",
    capacity: "Kapacita",
    upcoming: "Akce",
    noEvents: "Tady teď není v prodeji žádná akce.",
    show: "Zobrazit akce:",
  },
  reviews: {
    kicker: "Fanoušci říkají",
    title: "Drobné písmo, dobré recenze.",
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
    title: "Otázky a odpovědi.",
    items: [
      {
        q: "Co když se akce vyprodá během mé rezervace?",
        a: "Rezervace je nejdřív přijatá a o chvilku potvrzená, když jsou místa opravdu zabraná. Pokud mezitím poslední místa získal někdo jiný, rezervace se ukáže jako „vyprodáno“ a nic se neúčtuje. Nikdy nebudete mít vstupenku na místo, které neexistuje.",
      },
      {
        q: "Proč můžu rezervovat jen deset vstupenek najednou?",
        a: "Deset pokryje skoro každou partu přátel, rodinu nebo klubový výlet a zabrání tomu, aby jeden kupující zabral celý blok míst. Na víc můžete udělat další rezervaci, nejvýš pět za minutu.",
      },
      {
        q: "Potřebuju účet?",
        a: "K rezervaci musíte být přihlášení, aby byly vstupenky vedené na vaše jméno. Na tomto ukázkovém webu je jeden ukázkový zákazník a přihlášení je jedno tlačítko: nezadáváte žádné heslo. K procházení akcí účet nepotřebujete.",
      },
      {
        q: "Můžu dostat peníze zpátky?",
        a: "Zrušení a vrácení peněz zatím není hotové, ani v této ukázce, ani v systému za ní. Ve skutečném obchodě by platila pravidla pořadatele a zrušení by vrátilo místa zpět do prodeje.",
      },
      {
        q: "Můžu vstupenku dát někomu jinému?",
        a: "Zatím ne. Vstupenky patří zákazníkovi, který je rezervoval. Převody jsou v plánu spolu se zrušením.",
      },
      {
        q: "Jsou místa bezbariérová?",
        a: "Všech jedenáct míst má bezbariérový vstup a místa pro vozíčkáře, jejich počet se ale liší. Pokud potřebujete bezbariérové místo, napište před rezervací na podporu a ověříme to s provozovatelem.",
      },
      {
        q: "Je to skutečný prodej vstupenek?",
        a: "Ne. Perfora je portfoliový projekt. Akce jsou vymyšlené, nehnou se žádné peníze a nevydávají se skutečné vstupenky. Pravidla rezervace, chybová hlášení a limity jsou ale stejné jako v systému v Javě, který ukazuje.",
      },
    ],
  },
  help: {
    kicker: "Podpora",
    title: "Promluvte si s člověkem.",
    lead: "Dotazy k rezervaci, bezbariérovosti nebo spolupráci: napište a někdo vám odpoví. Je to ukázka, zprávy tedy dostane autor projektu.",
    emailLabel: "E-mail",
    hoursLabel: "Hodiny",
    responseLabel: "Doba odpovědi",
  },
};

export default cs;
