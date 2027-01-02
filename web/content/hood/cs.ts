import type { HoodContent } from "./en";

const cs: HoodContent = {
  meta: {
    description:
      "Jak backend Perfory v Javě zpracuje rezervaci. Spring Boot, Kafka, Keycloak a MySQL.",
  },
  intro: {
    lead: "Backend jsem napsal v Javě, abych se naučil, jak spolu komunikují mikroslužby. Tady se podíváte, co se děje s rezervací a co se stane, když něco vypadne.",
    github: "Zdrojový kód na GitHubu",
    stats: [
      { value: "4", label: "služby ve Spring Bootu" },
      { value: "5", label: "témat v Kafce" },
      { value: "3", label: "databázová schémata" },
      { value: "178", label: "automatických testů" },
    ],
    demoNote: "Tento web zatím není napojený na backend. Běží na ukázkových datech ve vašem prohlížeči a platí v něm stejná pravidla.",
  },
  architecture: {
    title: "Jeden vstup do systému",
    lead: "Zvenku je dostupná jen brána. Když služby potřebují odpověď hned, volají se přes REST. Když to může počkat, posílají si zprávy přes Kafku.",
    captions: [
      { title: "API brána", text: "Ověří každý token, uplatní role a limity a je jediným veřejným portem (8090)." },
      { title: "booking-service", text: "Uloží rezervaci jako PENDING spolu s řádkem v outboxu a čeká na výsledek." },
      { title: "order-service", text: "Zarezervuje místa jednou pro každou rezervaci a pošle odpověď zpět." },
      { title: "inventory-service", text: "Spravuje místa konání, akce a počty míst. Jedna atomická aktualizace na rezervaci." },
    ],
  },
  flow: {
    title: "Co se stane po kliknutí na Rezervovat",
    steps: [
      "Web pošle rezervaci na API bránu.",
      "Brána ověří token (podpis, vydavatele, publikum, roli) a předá ji službě rezervací.",
      "Služba rezervací token ověří znovu, najde zákazníka a zeptá se inventáře na rychlé brzké „málo vstupenek“.",
      "V jedné transakci uloží rezervaci jako PENDING spolu s řádkem v outboxu a odpoví 202 Accepted.",
      "Relé zveřejní řádek z outboxu do tématu booking-events v Kafce, takže uložená rezervace přežije i výpadek Kafky.",
      "Služba objednávek zarezervuje místa v inventáři. Rezervace je klíčovaná ID rezervace, takže opakovaná zpráva nikdy nezabere místa dvakrát.",
      "Odpověď zaznamená jednou pro každou rezervaci a pošle výsledek přes vlastní outbox do booking-results.",
      "Služba rezervací označí rezervaci jako CONFIRMED nebo REJECTED (s důvodem). Web to uvidí zhruba do sekundy.",
    ],
    failuresTitle: "Když něco selže",
    failures: [
      { what: "Kafka neběží", then: "Rezervace se stále ukládají jako PENDING; relé z outboxu je pošle, až bude Kafka zpět." },
      { what: "Inventář nebo databáze objednávek neběží", then: "Služba objednávek zkouší znovu s rostoucí pauzou (1 s až 30 s), dokud se to nepodaří; rezervace zůstává PENDING." },
      { what: "Událost rezervace nejde přečíst", then: "Jde do tématu mrtvých zpráv booking-events.DLT a rezervace se stane REJECTED / INVALID_REQUEST." },
      { what: "Zrušení nejde zpracovat", then: "Čeká v booking-cancellations.DLT a rezervace zůstane CANCELLING. Její místa už můžou být zpátky v prodeji, proto rozhodne člověk." },
      { what: "Cokoli nečekaného", then: "Šest pokusů s odstupem 1 až 16 sekund, potom téma mrtvých zpráv." },
      { what: "Zpráva přijde dvakrát", then: "Každý příjemce je klíčovaný ID rezervace, takže se nic nestane dvakrát." },
    ],
  },
  security: {
    title: "Jak je to zabezpečené",
    items: [
      { title: "Tokeny ověřené dvakrát", text: "JWT z Keycloaku se ověřují v bráně a znovu ve službě rezervací a inventáři: podpis, vydavatel a publikum." },
      { title: "Role a výchozí zamítnutí", text: "Každá cesta určuje roli, kterou potřebuje; co není uvedené, je zamítnuté." },
      { title: "Servisní účty", text: "Služba objednávek volá inventář vlastním tokenem (client credentials), ne tokenem uživatele." },
      { title: "Limity", text: "5 rezervací, 10 zrušení a 60 čtení rezervací na uživatele za minutu, 60 požadavků na katalog na IP. Nad limit: 429 s Retry-After." },
      { title: "Ochrana přihlášení", text: "Keycloak po opakovaných neúspěšných přihlášeních dočasně zamkne účet a vyžaduje hesla s 12+ znaky." },
      { title: "Bezpečnostní log", text: "Každé 401 a 403 se zapíše s uživatelem, cestou a IP; zalomení řádků se odstraní, aby nešlo podvrhnout řádky logu." },
      { title: "Zabezpečené kontejnery", text: "Uživatelé bez práv roota, pevné verze obrazů, přihlašovací údaje jen v souborech prostředí." },
    ],
  },
  api: {
    title: "Endpointy a chyby",
    lead: "Každá chyba má svůj kód a web podle něj vybere zprávu, kterou uvidíte.",
    endpointsTitle: "Endpointy (všechny přes bránu)",
    endpoints: [
      { method: "GET", path: "/api/v1/inventory/events", what: "Seznam všech akcí", role: "veřejné" },
      { method: "GET", path: "/api/v1/inventory/event/{id}", what: "Jedna akce s volnými místy a cenou", role: "veřejné" },
      { method: "POST", path: "/api/v1/booking", what: "Vytvořit rezervaci (202, PENDING)", role: "uživatel" },
      { method: "GET", path: "/api/v1/booking/{id}", what: "Jedna z mých rezervací se stavem", role: "uživatel" },
      { method: "GET", path: "/api/v1/booking?page&size", what: "Moje rezervace, nejnovější první", role: "uživatel" },
      { method: "POST", path: "/api/v1/booking/{id}/cancellation", what: "Zrušit potvrzenou rezervaci (202, CANCELLING)", role: "user" },
      { method: "PUT", path: "/api/v1/inventory/event/{id}/capacity", what: "Nastavit celkovou kapacitu akce", role: "admin" },
    ],
    errorsTitle: "Chybové kódy",
    errors: [
      { status: "400", code: "VALIDATION_FAILED", when: "Chybí akce nebo 0 či více než 10 vstupenek" },
      { status: "404", code: "EVENT_NOT_FOUND · BOOKING_NOT_FOUND", when: "Akce neexistuje nebo rezervace není vaše" },
      { status: "409", code: "NOT_ENOUGH_TICKETS", when: "Zbývá méně míst, než jste chtěli" },
      { status: "409", code: "BOOKING_NOT_CANCELLABLE", when: "Rezervace není potvrzená" },
      { status: "409", code: "EVENT_STARTED", when: "Akce už začala, nejde zrušit" },
      { status: "429", code: "RATE_LIMITED", when: "Nad limitem; počkejte Retry-After sekund" },
      { status: "503", code: "INVENTORY_UNAVAILABLE", when: "Inventář je nedostupný" },
    ],
  },
  stack: {
    title: "Postaveno na",
    backend: "Backend",
    web: "Tento web",
  },
  tradeoffs: {
    title: "Co by šlo zlepšit",
    items: [
      { title: "Krátké okno PENDING", text: "Rezervace je přijatá dřív, než jsou místa zarezervovaná, takže se klienti na výsledek ptají. Obvykle to trvá mnohem méně než sekundu." },
      { title: "Jeden server MySQL", text: "Každá služba má vlastní schéma a uživatele, ale sdílejí jeden server. V produkci by se rozdělily." },
      { title: "Mrtvá zpráva zamítne rezervaci", text: "Nečitelná událost se odloží, aby se na ni podíval člověk; nic ji automaticky nepřehraje znovu." },
      { title: "Limity v paměti", text: "Každá instance brány počítá sama. Více instancí by potřebovalo společné úložiště, například Redis." },
      { title: "Tři trace na rezervaci", text: "Relé z outboxu začínají nové trace. Uložení ID trace do řádku outboxu by je spojilo." },
    ],
  },
};

export default cs;
