import type { HoodContent } from "./en";

const sk: HoodContent = {
  meta: {
    description:
      "Ako backend Perfory v Jave spracuje rezerváciu. Spring Boot, Kafka, Keycloak a MySQL.",
  },
  intro: {
    lead: "Backend som napísal v Jave, aby som sa naučil, ako spolu komunikujú mikroslužby. Tu si pozriete, čo sa deje s rezerváciou a čo sa stane, keď niečo vypadne.",
    github: "Zdrojový kód na GitHube",
    stats: [
      { value: "4", label: "služby v Spring Boote" },
      { value: "5", label: "tém v Kafke" },
      { value: "3", label: "databázové schémy" },
      { value: "178", label: "automatických testov" },
    ],
    demoNote: "Tento web zatiaľ nie je napojený na backend. Beží na ukážkových dátach vo vašom prehliadači a platia v ňom rovnaké pravidlá.",
  },
  architecture: {
    title: "Jeden vstup do systému",
    lead: "Zvonku je dostupná len brána. Keď služby potrebujú odpoveď hneď, volajú sa cez REST. Keď to môže počkať, posielajú si správy cez Kafku.",
    captions: [
      { title: "API brána", text: "Overí každý token, uplatní roly a limity a je jediným verejným portom (8090)." },
      { title: "booking-service", text: "Uloží rezerváciu ako PENDING spolu s riadkom v outboxe a čaká na výsledok." },
      { title: "order-service", text: "Zarezervuje miesta raz pre každú rezerváciu a pošle odpoveď späť." },
      { title: "inventory-service", text: "Spravuje miesta konania, podujatia a počty miest. Jedna atomická aktualizácia na rezerváciu." },
    ],
  },
  flow: {
    title: "Čo sa stane po kliknutí na Rezervovať",
    steps: [
      "Web pošle rezerváciu na API bránu.",
      "Brána overí token (podpis, vydavateľa, publikum, rolu) a pošle ju ďalej službe rezervácií.",
      "Služba rezervácií token overí znova, nájde zákazníka a spýta sa inventára na rýchle skoré „málo vstupeniek“.",
      "V jednej transakcii uloží rezerváciu ako PENDING spolu s riadkom v outboxe a odpovie 202 Accepted.",
      "Relé zverejní riadok z outboxu do témy booking-events v Kafke, takže uložená rezervácia prežije aj výpadok Kafky.",
      "Služba objednávok zarezervuje miesta v inventári. Rezervácia je kľúčovaná ID rezervácie, takže opakovaná správa nikdy nezoberie miesta dvakrát.",
      "Odpoveď zaznamená raz pre každú rezerváciu a pošle výsledok cez vlastný outbox do booking-results.",
      "Služba rezervácií označí rezerváciu ako CONFIRMED alebo REJECTED (s dôvodom). Web to uvidí zhruba do sekundy.",
    ],
    failuresTitle: "Keď niečo zlyhá",
    failures: [
      { what: "Kafka nebeží", then: "Rezervácie sa stále ukladajú ako PENDING; relé z outboxu ich pošle, keď je Kafka späť." },
      { what: "Inventár alebo databáza objednávok nebeží", then: "Služba objednávok skúša znova s rastúcou pauzou (1 s až 30 s), kým sa to nepodarí; rezervácia ostáva PENDING." },
      { what: "Udalosť rezervácie sa nedá prečítať", then: "Ide do témy mŕtvych správ booking-events.DLT a rezervácia sa stane REJECTED / INVALID_REQUEST." },
      { what: "Zrušenie sa nedá spracovať", then: "Čaká v booking-cancellations.DLT a rezervácia ostane CANCELLING. Jej miesta už môžu byť späť v predaji, preto rozhodne človek." },
      { what: "Čokoľvek nečakané", then: "Šesť pokusov s odstupom 1 až 16 sekúnd, potom téma mŕtvych správ." },
      { what: "Správa príde dvakrát", then: "Každý príjemca je kľúčovaný ID rezervácie, takže sa nič nestane dvakrát." },
    ],
  },
  security: {
    title: "Ako je to zabezpečené",
    items: [
      { title: "Tokeny overené dvakrát", text: "JWT z Keycloaku sa overujú v bráne a znova v službe rezervácií a inventári: podpis, vydavateľ a publikum." },
      { title: "Roly a predvolené zamietnutie", text: "Každá cesta určuje rolu, ktorú potrebuje; čo nie je uvedené, je zamietnuté." },
      { title: "Servisné účty", text: "Služba objednávok volá inventár vlastným tokenom (client credentials), nie tokenom používateľa." },
      { title: "Limity", text: "5 rezervácií, 10 zrušení a 60 čítaní rezervácií na používateľa za minútu, 60 požiadaviek na katalóg na IP. Nad limit: 429 s Retry-After." },
      { title: "Ochrana prihlásenia", text: "Keycloak po opakovaných neúspešných prihláseniach dočasne zamkne účet a vyžaduje heslá s 12+ znakmi." },
      { title: "Bezpečnostný log", text: "Každé 401 a 403 sa zapíše s používateľom, cestou a IP; zalomenia riadkov sa odstránia, aby sa nedali podvrhnúť riadky logu." },
      { title: "Zabezpečené kontajnery", text: "Používatelia bez práv roota, pevné verzie obrazov, prihlasovacie údaje len v súboroch prostredia." },
    ],
  },
  api: {
    title: "Endpointy a chyby",
    lead: "Každá chyba má svoj kód a web podľa neho vyberie správu, ktorú uvidíte.",
    endpointsTitle: "Endpointy (všetky cez bránu)",
    endpoints: [
      { method: "GET", path: "/api/v1/inventory/events", what: "Zoznam všetkých podujatí", role: "verejné" },
      { method: "GET", path: "/api/v1/inventory/event/{id}", what: "Jedno podujatie s voľnými miestami a cenou", role: "verejné" },
      { method: "POST", path: "/api/v1/booking", what: "Vytvoriť rezerváciu (202, PENDING)", role: "používateľ" },
      { method: "GET", path: "/api/v1/booking/{id}", what: "Jedna z mojich rezervácií so stavom", role: "používateľ" },
      { method: "GET", path: "/api/v1/booking?page&size", what: "Moje rezervácie, najnovšie prvé", role: "používateľ" },
      { method: "POST", path: "/api/v1/booking/{id}/cancellation", what: "Zrušiť potvrdenú rezerváciu (202, CANCELLING)", role: "user" },
      { method: "PUT", path: "/api/v1/inventory/event/{id}/capacity", what: "Nastaviť celkovú kapacitu podujatia", role: "admin" },
    ],
    errorsTitle: "Chybové kódy",
    errors: [
      { status: "400", code: "VALIDATION_FAILED", when: "Chýba podujatie alebo 0 či viac ako 10 vstupeniek" },
      { status: "404", code: "EVENT_NOT_FOUND · BOOKING_NOT_FOUND", when: "Podujatie neexistuje alebo rezervácia nie je vaša" },
      { status: "409", code: "NOT_ENOUGH_TICKETS", when: "Ostáva menej miest, než ste chceli" },
      { status: "409", code: "BOOKING_NOT_CANCELLABLE", when: "Rezervácia nie je potvrdená" },
      { status: "409", code: "EVENT_STARTED", when: "Podujatie sa už začalo, nedá sa zrušiť" },
      { status: "429", code: "RATE_LIMITED", when: "Nad limitom; počkajte Retry-After sekúnd" },
      { status: "503", code: "INVENTORY_UNAVAILABLE", when: "Inventár je nedostupný" },
    ],
  },
  stack: {
    title: "Postavené na",
    backend: "Backend",
    web: "Tento web",
  },
  tradeoffs: {
    title: "Čo by sa dalo zlepšiť",
    items: [
      { title: "Krátke okno PENDING", text: "Rezervácia je prijatá skôr, než sú miesta zarezervované, takže klienti sa na výsledok pýtajú. Zvyčajne to trvá oveľa menej ako sekundu." },
      { title: "Jeden server MySQL", text: "Každá služba má vlastnú schému a používateľa, ale zdieľajú jeden server. V produkcii by sa rozdelili." },
      { title: "Mŕtva správa zamietne rezerváciu", text: "Nečitateľná udalosť sa odloží, aby sa na ňu pozrel človek; nič ju automaticky neprehrá znova." },
      { title: "Limity v pamäti", text: "Každá inštancia brány počíta sama. Viac inštancií by potrebovalo spoločné úložisko, napríklad Redis." },
      { title: "Tri trace na rezerváciu", text: "Relé z outboxu začínajú nové trace. Uloženie ID trace do riadku outboxu by ich spojilo." },
    ],
  },
};

export default sk;
