import type { HomeContent } from "./en";

const sk: HomeContent = {
  meta: {
    title: "Perfora: vstupenky započítané práve raz",
    description:
      "Koncerty, šport, divadlo a festivaly na Slovensku a v Česku. Predaj vstupeniek, ktorý nikdy nepredá to isté miesto dvakrát, postavený na mikroslužbách v Jave.",
  },
  hero: {
    kicker: "Sezóna 2027 · Slovensko a Česko",
    title: "Vaše miesto, započítané práve raz.",
    lead: "Koncerty, zápasy, divadlo a festivaly na jedenástich miestach od Bratislavy po Ostravu. Každá rezervácia si miesta vezme jedným krokom, takže tú istú poslednú vstupenku nikdy nekúpia dvaja.",
    primary: "Prezrieť podujatia",
    secondary: "Ako to funguje",
    nextEvent: "Najbližšie",
    seatsLeft: "voľných miest",
    cap: "Najviac 10 vstupeniek na rezerváciu",
    cities: "6 miest na Slovensku a v Česku",
  },
  rail: {
    kicker: "Čoskoro",
    title: "Práve v predaji",
    lead: "Potiahnite a prezrite si najbližšie termíny. Počty miest sú aktuálne.",
    prev: "Predchádzajúce podujatia",
    next: "Ďalšie podujatia",
    seeAll: "Všetky podujatia",
  },
  promise: {
    kicker: "Sľub",
    title: "Žiadne miesto nepredáme dvakrát.",
    paragraphs: [
      "K predaju navyše dochádza, keď obchod najprv overí, že sú miesta voľné, a až potom ich zoberie. Medzi overením a zobratím môže tie isté miesta kúpiť niekto iný. Pri rušnom spustení predaja tá medzera stačí.",
      "Perfora si miesta berie jedným krokom: počet klesne, len ak ostáva dosť miest, a toto rozhodnutie padne na jednom mieste. Na rezerváciu dostanete odpoveď hneď a o chvíľu neskôr potvrdenie, keď sú miesta naozaj vaše.",
    ],
    points: [
      { title: "Jeden krok, jeden počet", text: "Počet miest klesne v jednej aktualizácii databázy, takže nikdy nepadne pod nulu." },
      { title: "Desať vstupeniek na rezerváciu", text: "Dosť pre partiu priateľov, málo pre tabuľku prekupníka." },
      { title: "Férové tempo", text: "Päť rezervácií za minútu na zákazníka, aby skripty nevytlačili ľudí." },
      { title: "Úprimne, keď je vypredané", text: "Ak posledné miesta zmiznú, kým je vaša rezervácia na ceste, dozviete sa, že je vypredané. Nikdy nezaplatíte za miesto, ktoré nedostanete." },
    ],
  },
  steps: {
    kicker: "Ako prebieha rezervácia",
    title: "Od kliknutia po vstupenku v štyroch krokoch.",
    items: [
      { title: "Vyberte si podujatie", text: "Filtrujte podľa mesta, kategórie alebo dátumu. Každá karta ukazuje cenu a koľko miest ostáva práve teraz.", ticketKicker: "Krok 1 · Výber", stamp: "" },
      { title: "Prihláste sa", text: "Jedným kliknutím ako ukážkový zákazník. V skutočnom systéme je to účet v Keycloaku s vlastným heslom a ochranou proti hádaniu hesiel.", ticketKicker: "Krok 2 · Ukážkový zákazník", stamp: "" },
      { title: "Rezervujte až desať", text: "Rezervácia je prijatá hneď a ukazuje sa ako čakajúca, kým služba objednávok na pozadí berie miesta.", ticketKicker: "Krok 3 · Rezervované", stamp: "ČAKÁ" },
      { title: "Príde vstupenka", text: "Asi o sekundu je potvrdená a čaká v Mojich vstupenkách. Ak sa medzitým vypredalo, povie vám to.", ticketKicker: "Krok 4 · Vstupenka", stamp: "POTVRDENÉ" },
    ],
  },
  venues: {
    kicker: "Miesta",
    title: "Jedenásť miest, dve krajiny.",
    lead: "Od národného štadióna po divadlo s 900 miestami. Otvorte riadok a pozrite si program.",
    venue: "Miesto",
    city: "Mesto",
    capacity: "Kapacita",
    upcoming: "Podujatia",
    noEvents: "Tu momentálne nie je v predaji žiadne podujatie.",
    show: "Zobraziť podujatia:",
  },
  reviews: {
    kicker: "Fanúšikovia hovoria",
    title: "Drobné písmo, dobré recenzie.",
    prev: "Predchádzajúca recenzia",
    next: "Ďalšia recenzia",
    goTo: "Prejsť na recenziu",
    rating: "z 5",
    items: [
      { quote: "Dve vstupenky na derby za menej ako minútu. Počet miest klesal, kým som sa pozeral.", name: "Marek", city: "Košice", rating: 5 },
      { quote: "Páčilo sa mi, že mi hneď povedali, že je vypredané, namiesto toho, aby mi zobrali peniaze.", name: "Tereza", city: "Brno", rating: 5 },
      { quote: "Čisté, rýchle, žiadne odpočítavanie, ktoré na mňa kričí. Viac obchodov by malo vyzerať takto.", name: "Lukáš", city: "Praha", rating: 4 },
      { quote: "Rezervovala som pre celý zbor, desať miest naraz. Ten limit dáva zmysel.", name: "Zuzana", city: "Bratislava", rating: 5 },
      { quote: "Otvoril som to v električke na mobile a festival som mal skôr, než som vystupoval.", name: "Ondřej", city: "Ostrava", rating: 4 },
      { quote: "Vstupenka, ktorá sa sama vytlačí na obrazovku, je pekný detail.", name: "Petra", city: "Trenčín", rating: 5 },
    ],
  },
  faq: {
    kicker: "Časté otázky",
    title: "Otázky a odpovede.",
    items: [
      {
        q: "Čo ak sa podujatie vypredá počas mojej rezervácie?",
        a: "Rezervácia je najprv prijatá a o chvíľu potvrdená, keď sú miesta naozaj zobraté. Ak medzitým posledné miesta získal niekto iný, rezervácia sa ukáže ako „vypredané“ a nič sa neúčtuje. Nikdy nebudete mať vstupenku na miesto, ktoré neexistuje.",
      },
      {
        q: "Prečo môžem rezervovať len desať vstupeniek naraz?",
        a: "Desať pokryje takmer každú partiu priateľov, rodinu či klubový výlet a zabráni tomu, aby jeden kupujúci zobral celý blok miest. Na viac môžete urobiť ďalšiu rezerváciu, najviac päť za minútu.",
      },
      {
        q: "Potrebujem účet?",
        a: "Na rezerváciu musíte byť prihlásení, aby boli vstupenky vedené na vaše meno. Na tejto ukážkovej stránke je jeden ukážkový zákazník a prihlásenie je jedno tlačidlo: nezadávate žiadne heslo. Na prezeranie podujatí účet netreba.",
      },
      {
        q: "Môžem dostať peniaze späť?",
        a: "Zrušenie a vrátenie peňazí zatiaľ nie je hotové, ani v tejto ukážke, ani v systéme za ňou. V skutočnom obchode by platili pravidlá organizátora a zrušenie by vrátilo miesta späť do predaja.",
      },
      {
        q: "Môžem vstupenku dať niekomu inému?",
        a: "Zatiaľ nie. Vstupenky patria zákazníkovi, ktorý ich rezervoval. Prevody sú v pláne spolu so zrušením.",
      },
      {
        q: "Sú miesta bezbariérové?",
        a: "Všetkých jedenásť miest má bezbariérový vstup a miesta pre vozíčkarov, ich počet sa však líši. Ak potrebujete bezbariérové miesto, napíšte pred rezerváciou na podporu a overíme to s prevádzkovateľom.",
      },
      {
        q: "Je to skutočný predaj vstupeniek?",
        a: "Nie. Perfora je portfóliový projekt. Podujatia sú vymyslené, nepohnú sa žiadne peniaze a nevydávajú sa skutočné vstupenky. Pravidlá rezervácie, chybové hlásenia a limity sú však rovnaké ako v systéme v Jave, ktorý ukazuje.",
      },
    ],
  },
  help: {
    kicker: "Podpora",
    title: "Porozprávajte sa s človekom.",
    lead: "Otázky k rezervácii, bezbariérovosti alebo spolupráci: napíšte a niekto vám odpovie. Je to ukážka, správy teda dostane autor projektu.",
    emailLabel: "E-mail",
    hoursLabel: "Hodiny",
    responseLabel: "Čas odpovede",
  },
};

export default sk;
