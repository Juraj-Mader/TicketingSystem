import type { HomeContent } from "./en";

const sk: HomeContent = {
  meta: {
    title: "Perfora: vstupenky na koncerty, šport a divadlo",
    description:
      "Koncerty, šport, divadlo a festivaly na Slovensku a v Česku. Ukážkový predaj vstupeniek s backendom v Jave.",
  },
  hero: {
    kicker: "Sezóna 2027 · Slovensko a Česko",
    title: "Kam si vyrazíte nabudúce?",
    lead: "Koncerty, zápasy, divadlo a festivaly na jedenástich miestach od Bratislavy po Ostravu. Vyberte si podujatie a skúste si rezervovať vstupenku.",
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
    lead: "Potiahnite a pozrite si najbližšie termíny.",
    prev: "Predchádzajúce podujatia",
    next: "Ďalšie podujatia",
    seeAll: "Všetky podujatia",
  },
  promise: {
    kicker: "Férová rezervácia",
    title: "Jedno miesto, jedna vstupenka.",
    paragraphs: [
      "Keď sa začne predaj obľúbeného koncertu, o tie isté miesta má naraz záujem veľa ľudí. Ak obchod najprv overí voľné miesta a zoberie ich až potom, to isté miesto si môžu kúpiť dvaja.",
      "Tu sa oboje stane naraz. Odpoveď dostanete hneď a potvrdenie asi o sekundu, keď sú miesta vaše.",
    ],
    points: [
      { title: "Žiadne dvojité rezervácie", text: "Miesta sa zoberú, len ak ich ostáva dosť." },
      { title: "Desať vstupeniek na rezerváciu", text: "Partii priateľov to stačí, prekupníkom nie." },
      { title: "Päť rezervácií za minútu", text: "Aby boty nevykúpili všetko ako prvé." },
      { title: "Dozviete sa, že je vypredané", text: "Ak vás niekto o posledné miesta predbehne, povieme vám to a nič neplatíte." },
    ],
  },
  steps: {
    kicker: "Ako prebieha rezervácia",
    title: "Vstupenka v štyroch krokoch.",
    items: [
      { title: "Vyberte si podujatie", text: "Filtrujte podľa mesta, kategórie alebo dátumu. Cenu a voľné miesta vidíte pri každom podujatí.", ticketKicker: "Krok 1 · Výber", stamp: "" },
      { title: "Prihláste sa", text: "Stačí jedno kliknutie a ste dnu ako ukážkový zákazník. Heslo netreba.", ticketKicker: "Krok 2 · Ukážkový zákazník", stamp: "" },
      { title: "Rezervujte až desať", text: "Vyberte si počet vstupeniek. Kým sa miesta neobsadia, rezervácia čaká na potvrdenie.", ticketKicker: "Krok 3 · Rezervované", stamp: "ČAKÁ" },
      { title: "Príde vstupenka", text: "Asi o sekundu ju nájdete v Mojich vstupenkách.", ticketKicker: "Krok 4 · Vstupenka", stamp: "POTVRDENÉ" },
    ],
  },
  venues: {
    kicker: "Miesta",
    title: "Kde sa podujatia konajú.",
    lead: "Kliknite na miesto a pozrite si program.",
    venue: "Miesto",
    city: "Mesto",
    capacity: "Kapacita",
    upcoming: "Podujatia",
    noEvents: "Tu momentálne nie je v predaji žiadne podujatie.",
    show: "Zobraziť podujatia:",
  },
  reviews: {
    kicker: "Ukážkové recenzie",
    title: "Takto by mohli vyzerať recenzie.",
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
    title: "Na čo sa ľudia pýtajú.",
    items: [
      {
        q: "Čo ak sa podujatie vypredá počas mojej rezervácie?",
        a: "Pri rezervácii uvidíte „vypredané“ a nič neplatíte. Rezerváciu potvrdíme až vtedy, keď sú miesta vaše.",
      },
      {
        q: "Prečo môžem rezervovať len desať vstupeniek naraz?",
        a: "Aby jeden človek nevykúpil celý sektor. Ak potrebujete viac, urobte ďalšiu rezerváciu.",
      },
      {
        q: "Potrebujem účet?",
        a: "Len na rezerváciu. Ukážka má jedného spoločného zákazníka, takže sa prihlásite jedným tlačidlom a bez hesla. Podujatia si pozriete aj bez prihlásenia.",
      },
      {
        q: "Môžem dostať peniaze späť?",
        a: "Nič tu neplatíte, takže niet čo vracať. Rezervácia sa zatiaľ nedá zrušiť.",
      },
      {
        q: "Môžem vstupenku dať niekomu inému?",
        a: "Zatiaľ nie. Vstupenky ostávajú zákazníkovi, ktorý ich rezervoval.",
      },
      {
        q: "Sú miesta bezbariérové?",
        a: "Miesta sú skutočné, ale Perfora s nimi nemá nič spoločné. Na bezbariérový vstup a miesta pre vozíčkarov sa opýtajte priamo prevádzkovateľa.",
      },
      {
        q: "Je to skutočný predaj vstupeniek?",
        a: "Nie. Perfora je môj portfóliový projekt. Podujatia sú vymyslené, nič neplatíte a skutočnú vstupenku nedostanete.",
      },
    ],
  },
  help: {
    kicker: "Podpora",
    title: "Napíšte nám.",
    lead: "Máte otázku k stránke alebo k projektu? Použite formulár. Perfora je ukážka, správy sú teda určené autorovi projektu.",
    hoursLabel: "Hodiny",
    responseLabel: "Čas odpovede",
  },
};

export default sk;
