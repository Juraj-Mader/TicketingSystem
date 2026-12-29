import type { EventInventory } from "@/lib/api/types";
import type { Locale } from "@/lib/i18n";

// What the website adds to the backend's events: a description and a programme in each language, and a tint.
// The backend's data (name, date, venue, price, tickets left) always comes from the API.

export type Tint = "sage" | "paper" | "forest" | "stamp";

export interface ProgrammeItem {
  time: string;
  label: string;
}

export interface EventContent {
  description: string;
  programme: ProgrammeItem[];
  tint: Tint;
}

export type EventView = EventInventory & { content: EventContent };

type Localized = Record<Locale, { description: string; programme: [string, string][] }>;

const content: Record<number, { tint: Tint; text: Localized }> = {
  1: {
    tint: "forest",
    text: {
      en: {
        description:
          "A Nordic indie band brings its widescreen, slow-building songs to the national stadium for one summer night. Expect a long set, a choir of twenty and a light show tuned to the last minutes of daylight.",
        programme: [["17:30", "Gates open"], ["18:45", "Support: Tatra Lowlands"], ["19:30", "Northbound Echoes"], ["22:15", "Curfew"]],
      },
      sk: {
        description:
          "Severská indie kapela prináša svoje široké, pomaly gradujúce piesne na národný štadión na jednu letnú noc. Čaká vás dlhý set, dvadsaťčlenný zbor a svetelná show naladená na posledné minúty dňa.",
        programme: [["17:30", "Otvorenie brán"], ["18:45", "Predkapela: Tatra Lowlands"], ["19:30", "Northbound Echoes"], ["22:15", "Koniec"]],
      },
      cs: {
        description:
          "Severská indie kapela přiváží své široké, pomalu gradující písně na národní stadion na jednu letní noc. Čeká vás dlouhý set, dvacetičlenný sbor a světelná show sladěná s posledními minutami dne.",
        programme: [["17:30", "Otevření bran"], ["18:45", "Předkapela: Tatra Lowlands"], ["19:30", "Northbound Echoes"], ["22:15", "Konec"]],
      },
    },
  },
  2: {
    tint: "sage",
    text: {
      en: {
        description:
          "The best players from both sides of the Danube meet for a charity all-star game in the home of Slovak hockey. Skills competition first, then three fast periods with nothing to lose.",
        programme: [["15:30", "Doors open"], ["16:00", "Skills competition"], ["17:00", "Face-off"], ["19:30", "Autograph session"]],
      },
      sk: {
        description:
          "Najlepší hráči z oboch brehov Dunaja sa stretnú v charitatívnom zápase hviezd v dome slovenského hokeja. Najprv súťaž zručností, potom tri rýchle tretiny, v ktorých sa nemá čo stratiť.",
        programme: [["15:30", "Otvorenie"], ["16:00", "Súťaž zručností"], ["17:00", "Úvodné buly"], ["19:30", "Autogramiáda"]],
      },
      cs: {
        description:
          "Nejlepší hráči z obou břehů Dunaje se potkají v charitativním zápase hvězd v domově slovenského hokeje. Nejdřív soutěž dovedností, pak tři rychlé třetiny, ve kterých se nemá co ztratit.",
        programme: [["15:30", "Otevření"], ["16:00", "Soutěž dovedností"], ["17:00", "Úvodní buly"], ["19:30", "Autogramiáda"]],
      },
    },
  },
  3: {
    tint: "stamp",
    text: {
      en: {
        description:
          "Košice's eastern derby under the steel roof: two rival clubs, one sold-out rink and the loudest second period in the league. Standing sections open early for the choreography.",
        programme: [["16:30", "Doors open"], ["17:30", "Fan choreography"], ["18:00", "Face-off"]],
      },
      sk: {
        description:
          "Východné derby pod oceľovou strechou košickej arény: dva rivalské kluby, vypredaný zimák a najhlasnejšia druhá tretina v lige. Státie sa otvára skôr kvôli choreografii.",
        programme: [["16:30", "Otvorenie"], ["17:30", "Choreografia fanúšikov"], ["18:00", "Úvodné buly"]],
      },
      cs: {
        description:
          "Východní derby pod ocelovou střechou košické arény: dva rivalské kluby, vyprodaný zimák a nejhlasitější druhá třetina v lize. Stání se otevírá dřív kvůli choreografii.",
        programme: [["16:30", "Otevření"], ["17:30", "Choreografie fanoušků"], ["18:00", "Úvodní buly"]],
      },
    },
  },
  4: {
    tint: "paper",
    text: {
      en: {
        description:
          "A new Slovak play about a lighthouse keeper's family on the Danube, told in two acts: one loud, one almost silent. Performed in Slovak with English surtitles.",
        programme: [["18:30", "Doors open"], ["19:00", "Act one"], ["20:10", "Interval"], ["20:30", "Act two"]],
      },
      sk: {
        description:
          "Nová slovenská hra o rodine strážcu majáka na Dunaji v dvoch dejstvách: jednom hlučnom a jednom takmer tichom. Hrá sa po slovensky s anglickými titulkami.",
        programme: [["18:30", "Otvorenie"], ["19:00", "Prvé dejstvo"], ["20:10", "Prestávka"], ["20:30", "Druhé dejstvo"]],
      },
      cs: {
        description:
          "Nová slovenská hra o rodině strážce majáku na Dunaji ve dvou dějstvích: jednom hlučném a jednom téměř tichém. Hraje se slovensky s anglickými titulky.",
        programme: [["18:30", "Otevření"], ["19:00", "První dějství"], ["20:10", "Přestávka"], ["20:30", "Druhé dějství"]],
      },
    },
  },
  5: {
    tint: "sage",
    text: {
      en: {
        description:
          "Three stages on a working airfield, from midday to past midnight: electronic, guitar and a quiet tent for the morning after. Camping opens the day before.",
        programme: [["12:00", "Gates and camping"], ["14:00", "Runway stage opens"], ["21:00", "Headliner"], ["01:30", "Last set"]],
      },
      sk: {
        description:
          "Tri pódiá na fungujúcom letisku od obeda až po polnoc: elektronika, gitary a tichý stan na ráno po. Kemping sa otvára deň vopred.",
        programme: [["12:00", "Brány a kemping"], ["14:00", "Otvorenie pódia Runway"], ["21:00", "Headliner"], ["01:30", "Posledný set"]],
      },
      cs: {
        description:
          "Tři pódia na fungujícím letišti od poledne až po půlnoc: elektronika, kytary a tichý stan na ráno potom. Kemp se otevírá den předem.",
        programme: [["12:00", "Brány a kemp"], ["14:00", "Otevření pódia Runway"], ["21:00", "Headliner"], ["01:30", "Poslední set"]],
      },
    },
  },
  6: {
    tint: "forest",
    text: {
      en: {
        description:
          "A Prague shoegaze trio plays its second record front to back, loud and slow, in Karlín's converted factory hall. Earplugs at the bar.",
        programme: [["19:00", "Doors open"], ["20:00", "Velvet Static"], ["22:00", "DJ set"]],
      },
      sk: {
        description:
          "Pražské shoegaze trio zahrá svoj druhý album od začiatku do konca, nahlas a pomaly, v prestavanej továrenskej hale v Karlíne. Štuple do uší nájdete pri bare.",
        programme: [["19:00", "Otvorenie"], ["20:00", "Velvet Static"], ["22:00", "DJ set"]],
      },
      cs: {
        description:
          "Pražské shoegaze trio zahraje svou druhou desku od začátku do konce, nahlas a pomalu, v přestavěné tovární hale v Karlíně. Špunty do uší najdete u baru.",
        programme: [["19:00", "Otevření"], ["20:00", "Velvet Static"], ["22:00", "DJ set"]],
      },
    },
  },
  7: {
    tint: "paper",
    text: {
      en: {
        description:
          "A 60-piece orchestra plays film and game scores under a ceiling of moving lights. The second half is the audience's: the setlist was voted for online.",
        programme: [["19:00", "Doors open"], ["20:00", "Part one"], ["21:00", "Interval"], ["21:20", "Part two: your picks"]],
      },
      sk: {
        description:
          "Šesťdesiatčlenný orchester hrá filmovú a hernú hudbu pod stropom z pohyblivých svetiel. Druhá polovica patrí publiku: playlist vybrali ľudia v hlasovaní.",
        programme: [["19:00", "Otvorenie"], ["20:00", "Prvá časť"], ["21:00", "Prestávka"], ["21:20", "Druhá časť: váš výber"]],
      },
      cs: {
        description:
          "Šedesátičlenný orchestr hraje filmovou a herní hudbu pod stropem z pohyblivých světel. Druhá polovina patří publiku: playlist vybrali lidé v hlasování.",
        programme: [["19:00", "Otevření"], ["20:00", "První část"], ["21:00", "Přestávka"], ["21:20", "Druhá část: váš výběr"]],
      },
    },
  },
  8: {
    tint: "stamp",
    text: {
      en: {
        description:
          "Brno's opera house stages a chamber opera about a clockmaker's daughter who stops time for one evening. Sung in Czech with English and Slovak surtitles.",
        programme: [["18:30", "Doors open"], ["19:00", "First half"], ["20:00", "Interval"], ["20:20", "Second half"]],
      },
      sk: {
        description:
          "Brnianska opera uvádza komornú operu o hodinárovej dcére, ktorá na jeden večer zastaví čas. Spieva sa po česky s anglickými a slovenskými titulkami.",
        programme: [["18:30", "Otvorenie"], ["19:00", "Prvá polovica"], ["20:00", "Prestávka"], ["20:20", "Druhá polovica"]],
      },
      cs: {
        description:
          "Brněnská opera uvádí komorní operu o hodinářově dceři, která na jeden večer zastaví čas. Zpívá se česky s anglickými a slovenskými titulky.",
        programme: [["18:30", "Otevření"], ["19:00", "První polovina"], ["20:00", "Přestávka"], ["20:20", "Druhá polovina"]],
      },
    },
  },
  9: {
    tint: "sage",
    text: {
      en: {
        description:
          "The deciding game of the Czech basketball finals, in the round hall next to the Brno exhibition grounds. Family zone and free-throw contest before tip-off.",
        programme: [["17:00", "Doors open"], ["17:30", "Free-throw contest"], ["18:30", "Tip-off"]],
      },
      sk: {
        description:
          "Rozhodujúci zápas českého basketbalového finále v okrúhlej hale vedľa brnianskeho výstaviska. Pred úvodným rozskokom rodinná zóna a súťaž v trestných hodoch.",
        programme: [["17:00", "Otvorenie"], ["17:30", "Súťaž v trestných hodoch"], ["18:30", "Úvodný rozskok"]],
      },
      cs: {
        description:
          "Rozhodující zápas českého basketbalového finále v kulaté hale vedle brněnského výstaviště. Před úvodním rozskokem rodinná zóna a soutěž v trestných hodech.",
        programme: [["17:00", "Otevření"], ["17:30", "Soutěž v trestných hodech"], ["18:30", "Úvodní rozskok"]],
      },
    },
  },
  10: {
    tint: "forest",
    text: {
      en: {
        description:
          "A late jazz-and-electronics session in Lucerna's historic ballroom, under the famous upside-down horse. Only a handful of tickets are left.",
        programme: [["20:30", "Doors open"], ["21:00", "First set"], ["22:30", "Second set"], ["00:30", "Close"]],
      },
      sk: {
        description:
          "Neskorá jazzovo-elektronická session v historickej sále Lucerny, pod slávnym obráteným koňom. Zostáva už len pár vstupeniek.",
        programme: [["20:30", "Otvorenie"], ["21:00", "Prvý set"], ["22:30", "Druhý set"], ["00:30", "Koniec"]],
      },
      cs: {
        description:
          "Pozdní jazzově-elektronická session v historickém sále Lucerny, pod slavným obráceným koněm. Zbývá už jen pár vstupenek.",
        programme: [["20:30", "Otevření"], ["21:00", "První set"], ["22:30", "Druhý set"], ["00:30", "Konec"]],
      },
    },
  },
  11: {
    tint: "paper",
    text: {
      en: {
        description:
          "A folk and acoustic weekend among the blast furnaces of Ostrava's old ironworks. Two days, four stages, workshops for kids and a Sunday singalong.",
        programme: [["14:00", "Gates open"], ["15:00", "Furnace stage"], ["20:00", "Headliner"], ["Sun 11:00", "Singalong"]],
      },
      sk: {
        description:
          "Folkový a akustický víkend medzi vysokými pecami starých ostravských železiarní. Dva dni, štyri pódiá, dielne pre deti a nedeľné spoločné spievanie.",
        programme: [["14:00", "Otvorenie brán"], ["15:00", "Pódium Pec"], ["20:00", "Headliner"], ["Ne 11:00", "Spoločné spievanie"]],
      },
      cs: {
        description:
          "Folkový a akustický víkend mezi vysokými pecemi starých ostravských železáren. Dva dny, čtyři pódia, dílny pro děti a nedělní společné zpívání.",
        programme: [["14:00", "Otevření bran"], ["15:00", "Pódium Pec"], ["20:00", "Headliner"], ["Ne 11:00", "Společné zpívání"]],
      },
    },
  },
  12: {
    tint: "stamp",
    text: {
      en: {
        description:
          "Contemporary ballet lit only by neon tubes the dancers carry and rearrange on stage. Seventy minutes without an interval.",
        programme: [["19:00", "Doors open"], ["19:30", "Performance (70 min)"]],
      },
      sk: {
        description:
          "Súčasný balet osvetlený len neónovými trubicami, ktoré tanečníci nosia a prestavujú po javisku. Sedemdesiat minút bez prestávky.",
        programme: [["19:00", "Otvorenie"], ["19:30", "Predstavenie (70 min)"]],
      },
      cs: {
        description:
          "Současný balet osvětlený jen neonovými trubicemi, které tanečníci nosí a přestavují po jevišti. Sedmdesát minut bez přestávky.",
        programme: [["19:00", "Otevření"], ["19:30", "Představení (70 min)"]],
      },
    },
  },
};

// Content for an event the site has no text for (live mode with an event added in the backend)
const fallback: Record<Locale, string> = {
  en: "More details about this event will follow soon. The date, venue, price and tickets left come straight from the ticketing system.",
  sk: "Viac podrobností o tomto podujatí doplníme čoskoro. Dátum, miesto, cena a zostávajúce vstupenky prichádzajú priamo zo systému.",
  cs: "Více podrobností o této akci doplníme brzy. Datum, místo, cena a zbývající vstupenky přicházejí přímo ze systému.",
};

export function eventContent(eventId: number, locale: Locale): EventContent {
  const entry = content[eventId];
  if (!entry) {
    return { description: fallback[locale], programme: [], tint: "sage" };
  }
  const text = entry.text[locale];
  return {
    description: text.description,
    programme: text.programme.map(([time, label]) => ({ time, label })),
    tint: entry.tint,
  };
}

export function toEventView(event: EventInventory, locale: Locale): EventView {
  return { ...event, content: eventContent(event.eventId, locale) };
}
