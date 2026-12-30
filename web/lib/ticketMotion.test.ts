import { describe, expect, it } from "vitest";
import { CONFIG, advance, evenOut, fit, lean, spawn, step, type Env, type Ticket } from "./ticketMotion";

// A small seeded generator, so a failure can be repeated
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const DT = 1 / 60;
const env = (over: Partial<Env> = {}): Env => ({ width: 1440, height: 900, random: seeded(1), ...over });
const falling = (over: Partial<Ticket> = {}): Ticket => ({
  ...spawn(env(), CONFIG.scale.desktop),
  mode: "falling",
  delay: 0,
  y: 300,
  style: "flat",
  rest: 0,
  angle: 0,
  turning: 0,
  drift: 0,
  ...over,
});

// A new ticket with the given way of falling
function styled(style: Ticket["style"], random: () => number): Ticket {
  for (;;) {
    const t = spawn(env({ random }), CONFIG.scale.desktop);
    if (t.style === style) return { ...t, mode: "falling" };
  }
}

describe("spawn", () => {
  it("starts above the screen with every value inside its configured range", () => {
    const e = env();
    for (let i = 0; i < 200; i++) {
      const t = spawn(e, CONFIG.scale.desktop);
      expect(t.y).toBeLessThan(0);
      expect(Math.abs(t.angle)).toBeLessThanOrEqual(180);
      expect(t.fall).toBeGreaterThanOrEqual(CONFIG.fall[0]);
      expect(t.fall).toBeLessThanOrEqual(CONFIG.fall[1]);
      expect(t.x).toBeGreaterThanOrEqual(0);
      expect(t.x).toBeLessThanOrEqual(e.width);
    }
  });
});

describe("ways of falling", () => {
  const turnBetween = (a: number, b: number) => b - a - 360 * Math.round((b - a) / 360);
  // A ticket's turning speed on every step of a long fall
  const speeds = (t: Ticket, steps: number) => {
    const list: number[] = [];
    for (let i = 0; i < steps; i++) {
      t.y = 300;
      t.x = 700;
      const before = t.angle;
      step(t, DT, env());
      list.push(turnBetween(before, t.angle) / DT);
    }
    return list;
  };

  it("mixes them, so tickets on the screen together don't fall alike", () => {
    const random = seeded(11);
    const others: Ticket[] = [];
    while (others.length < 6) others.push(spawn(env({ random, others }), CONFIG.scale.desktop));
    for (const style of ["flat", "upright"]) expect(others.filter((t) => t.style === style)).toHaveLength(3);
  });

  it("holds flat tickets mostly horizontal and upright ones mostly vertical", () => {
    const random = seeded(31);
    const steepness = (style: Ticket["style"]) => {
      let sum = 0;
      for (let n = 0; n < 40; n++) {
        const t = styled(style, random);
        speeds(t, 300);
        for (let i = 0; i < 600; i++) {
          t.y = 300;
          step(t, DT, env());
          sum += Math.abs(Math.sin((t.angle * Math.PI) / 180)) / 24000;
        }
      }
      return sum;
    };
    expect(steepness("flat")).toBeLessThan(0.5);
    expect(steepness("upright")).toBeGreaterThan(0.8);
  });

  it("never turns over or turns fast", () => {
    const random = seeded(91);
    for (let n = 0; n < 150; n++) {
      const list = speeds({ ...spawn(env({ random }), CONFIG.scale.desktop), mode: "falling" }, 1800);
      let turned = 0;
      const angles = list.map((v) => (turned += v * DT));
      expect(Math.max(...angles) - Math.min(...angles)).toBeLessThan(150);
      expect(Math.max(...list.map(Math.abs))).toBeLessThan(65);
    }
  });

  it("never swings like a clock: the time between turns keeps changing", () => {
    const random = seeded(41);
    let spread = 0;
    for (let n = 0; n < 80; n++) {
      const list = speeds(styled("flat", random), 7200);
      const turns = list.flatMap((v, i) => (i > 0 && v > 0 !== list[i - 1] > 0 ? [i] : []));
      const gaps = turns.slice(1).map((v, i) => v - turns[i]);
      const mean = gaps.reduce((a, b) => a + b) / gaps.length;
      spread += Math.sqrt(gaps.reduce((a, b) => a + (b - mean) ** 2, 0) / gaps.length) / mean / 80;
    }
    expect(spread).toBeGreaterThan(0.2);
  });

  it("gives every ticket its own movement, also within one way of falling", () => {
    const random = seeded(51);
    const all = Array.from({ length: 8 }, () =>
      speeds(styled("flat", random), 3600),
    );
    const alike = (a: number[], b: number[]) => {
      const dot = (x: number[], y: number[]) => x.reduce((sum, v, i) => sum + v * y[i], 0);
      return Math.abs(dot(a, b)) / Math.sqrt(dot(a, a) * dot(b, b));
    };
    const pairs = all.flatMap((a, i) => all.slice(0, i).map((b) => alike(a, b)));
    expect(pairs.reduce((a, b) => a + b) / pairs.length).toBeLessThan(0.3);
  });

  it("never changes its turning speed abruptly", () => {
    const random = seeded(21);
    for (let n = 0; n < 60; n++) {
      const list = speeds({ ...spawn(env({ random }), CONFIG.scale.desktop), mode: "falling" }, 900);
      list.slice(1).forEach((v, i) => {
        expect(Math.abs(v - list[i])).toBeLessThan(6);
      });
    }
  });
});

describe("changing direction", () => {
  it("never pauses: no ticket stays without turning, and none slows down much", () => {
    const random = seeded(61);
    const waits: number[] = [];
    const slowest: number[] = [];
    for (let n = 0; n < 240; n++) {
      const t: Ticket = { ...spawn(env({ random }), CONFIG.scale.desktop), mode: "falling" };
      const speeds: number[] = [];
      let wait = 0;
      let longest = 0;
      for (let i = 0; i < 1200; i++) {
        t.y = 300;
        t.x = 700;
        step(t, DT, env());
        speeds.push(Math.hypot(t.x - 700, t.y - 300) / DT);
        wait = Math.abs(t.turning) < 4 ? wait + DT : 0;
        longest = Math.max(longest, wait);
      }
      waits.push(longest);
      slowest.push(Math.min(...speeds.slice(120)) / (speeds.reduce((a, b) => a + b) / speeds.length));
    }
    const typical = (list: number[]) => list.sort((a, b) => a - b)[list.length >> 1];
    expect(typical(waits)).toBeLessThan(0.6);
    expect(typical(slowest)).toBeGreaterThan(0.75);
  });
});

describe("sideways spread", () => {
  it("starts a ticket away from the others", () => {
    const random = seeded(5);
    const others = [100, 200, 300, 400].map((x) => falling({ x }));
    let near = 0;
    for (let i = 0; i < 200; i++) if (spawn(env({ random, others }), CONFIG.scale.desktop).x < 450) near++;
    expect(near).toBeLessThan(20);
  });

  it("turns the drift back at the sides, so tickets stay on the screen", () => {
    const random = seeded(9);
    const e = env({ random });
    let outside = 0;
    for (let n = 0; n < 500; n++) {
      const t: Ticket = { ...spawn(e, CONFIG.scale.desktop), mode: "falling" };
      for (let i = 0; i < 6000 && t.y < 700; i++) step(t, DT, e);
      if (t.x < 0 || t.x > e.width) outside++;
    }
    expect(outside).toBeLessThan(15);
  });
});

describe("sway and tilt", () => {
  it("slides toward the side it tilts to, carried on by its momentum", () => {
    const random = seeded(71);
    for (const style of ["flat", "upright"] as const) {
      let together = 0;
      let glide = 0;
      let tilt = 0;
      for (let n = 0; n < 20; n++) {
        const t: Ticket = { ...styled(style, random), drift: 0, push: 0 };
        for (let i = 0; i < 1800; i++) {
          t.y = 300;
          t.x = 700;
          step(t, DT, env());
          together += (t.x - 700) * lean(t.angle);
          glide += (t.x - 700) ** 2;
          tilt += lean(t.angle) ** 2;
        }
      }
      expect(together / Math.sqrt(glide * tilt)).toBeGreaterThan(0.6);
    }
  });

  it("falls slowest when level and faster when tilted", () => {
    const fallAt = (angle: number) => {
      const t = falling({ angle });
      const y = t.y;
      step(t, DT, env());
      return t.y - y;
    };
    expect(fallAt(0)).toBeLessThan(fallAt(35) * 0.9);
  });
});

describe("falling", () => {
  it("never moves a ticket up", () => {
    const random = seeded(7);
    for (let n = 0; n < 50; n++) {
      const t: Ticket = { ...spawn(env({ random }), CONFIG.scale.desktop), mode: "falling" };
      for (let i = 0; i < 600; i++) {
        const y = t.y;
        const event = step(t, DT, env({ random }));
        if (event !== "respawn" && t.mode === "falling") expect(t.y).toBeGreaterThan(y);
      }
    }
  });
});

describe("footer", () => {
  it("lets tickets fall on behind it, and drops them from the top again once they are out of sight", () => {
    const e = env({ height: 600 });
    const t = falling({ y: 560 });
    let y = t.y;
    let event;
    for (let i = 0; i < 1200 && !event; i++) {
      y = t.y;
      event = step(t, DT, e);
      if (!event) expect(t.y).toBeGreaterThan(y);
    }
    expect(event).toBe("respawn");
    // Its whole height had passed the edge
    expect(y).toBeGreaterThan(600);
    expect(t.y).toBeLessThan(0);
  });
});

describe("advance", () => {
  it("moves a ticket the same in one go as frame by frame", () => {
    const once = falling();
    const often = { ...once };
    advance(once, 0.1, env());
    for (let n = 0; n < 6; n++) step(often, DT, env());
    expect(once.y).toBeCloseTo(often.y);
    expect(once.x).toBeCloseTo(often.x);
    expect(once.angle).toBeCloseTo(often.angle);
  });
});

describe("fit", () => {
  const page = (height: number, random: () => number) => env({ height, random });

  it("starts with tickets already falling, spread over the whole page", () => {
    const random = seeded(81);
    for (let n = 0; n < 20; n++) {
      const tickets: Ticket[] = [];
      fit(tickets, page(6600, random), 60, CONFIG.scale.desktop);
      expect(tickets).toHaveLength(60);
      expect(tickets.every((t) => t.mode === "falling")).toBe(true);
      // One in every sixtieth of the height
      expect(new Set(tickets.map((t) => Math.floor((t.y / 6600) * 60))).size).toBe(60);
    }
  });

  it("fills only the new part when the page grows, and leaves the other tickets alone", () => {
    const random = seeded(82);
    const tickets: Ticket[] = [];
    fit(tickets, page(1800, random), 16, CONFIG.scale.desktop);
    const before = tickets.map((t) => ({ ...t }));
    fit(tickets, page(5400, random), 48, CONFIG.scale.desktop, 1800);
    expect(tickets).toHaveLength(48);
    expect(tickets.slice(0, 16)).toEqual(before);
    expect(tickets.slice(16).every((t) => t.y >= 1800 && t.y <= 5400)).toBe(true);
  });

  it("drops the tickets below the end when the page gets shorter", () => {
    const random = seeded(83);
    const tickets: Ticket[] = [];
    fit(tickets, page(5400, random), 48, CONFIG.scale.desktop);
    const staying = tickets.filter((t) => t.y <= 1800).map((t) => ({ ...t }));
    fit(tickets, page(1800, random), 16, CONFIG.scale.desktop, 5400);
    expect(tickets.slice(0, staying.length)).toEqual(staying);
    expect(tickets.every((t) => t.y <= 1800)).toBe(true);
  });
});

describe("evenOut", () => {
  it("keeps tickets from bunching up on a long page", () => {
    // How unevenly tickets are spread over the page's screenfuls after five minutes
    const unevenness = (even: boolean) => {
      const random = seeded(84);
      let sum = 0;
      for (let n = 0; n < 6; n++) {
        const tickets: Ticket[] = [];
        const e = env({ height: 7200, random, others: tickets });
        fit(tickets, e, 64, CONFIG.scale.desktop);
        for (let i = 0; i < 3000; i++) {
          if (even) evenOut(tickets, 0.1, 7200, 900, 8);
          for (const t of tickets) step(t, 0.1, e);
        }
        for (let top = 0; top < 7200; top += 900) sum += (tickets.filter((t) => t.y >= top && t.y < top + 900).length - 8) ** 2;
      }
      return sum;
    };
    expect(unevenness(true)).toBeLessThan(unevenness(false) * 0.6);
  });

  it("changes a ticket's speed only gradually and within its limit", () => {
    const tickets = [falling({ y: 300 }), falling({ y: 301 }), falling({ y: 302 })];
    for (let i = 0; i < 100; i++) {
      const before = tickets.map((t) => t.hurry);
      evenOut(tickets, 0.1, 5000, 900, 8);
      tickets.forEach((t, k) => {
        expect(Math.abs(t.hurry - before[k])).toBeLessThan(0.06);
        expect(Math.abs(t.hurry - 1)).toBeLessThanOrEqual(CONFIG.even.most);
      });
    }
  });
});
