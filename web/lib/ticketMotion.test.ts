import { describe, expect, it } from "vitest";
import { CONFIG, advance, blowWind, lean, predict, scatter, spawn, step, type Env, type Ticket } from "./ticketMotion";

// A small seeded generator, so a failure can be repeated
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const DT = 1 / 60;
const env = (over: Partial<Env> = {}): Env => ({ width: 1440, height: 900, edge: 5000, wind: 0, random: seeded(1), ...over });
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
  const speeds = (t: Ticket, steps: number, wind: (i: number) => number = () => 0) => {
    const list: number[] = [];
    for (let i = 0; i < steps; i++) {
      t.y = 300;
      t.x = 700;
      const before = t.angle;
      step(t, DT, env({ wind: wind(i) }));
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

  it("never turns over or turns fast, however hard the page is scrolled", () => {
    const random = seeded(91);
    const gusts = [() => 0, () => 1, (i: number) => (i % 240 < 90 ? 1 : 0)];
    for (let n = 0; n < 150; n++) {
      const list = speeds({ ...spawn(env({ random }), CONFIG.scale.desktop), mode: "falling" }, 1800, gusts[n % 3]);
      let turned = 0;
      const angles = list.map((v) => (turned += v * DT));
      expect(Math.max(...angles) - Math.min(...angles)).toBeLessThan(150);
      expect(Math.max(...list.map(Math.abs))).toBeLessThan(65);
    }
  });

  it("never swings like a clock: the time between turns keeps changing", () => {
    const random = seeded(41);
    let spread = 0;
    for (let n = 0; n < 20; n++) {
      const list = speeds(styled("flat", random), 7200);
      const turns = list.flatMap((v, i) => (i > 0 && v > 0 !== list[i - 1] > 0 ? [i] : []));
      const gaps = turns.slice(1).map((v, i) => v - turns[i]);
      const mean = gaps.reduce((a, b) => a + b) / gaps.length;
      spread += Math.sqrt(gaps.reduce((a, b) => a + (b - mean) ** 2, 0) / gaps.length) / mean / 20;
    }
    expect(spread).toBeGreaterThan(0.25);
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

  it("never changes its turning speed abruptly, not even in a gust", () => {
    const random = seeded(21);
    for (let n = 0; n < 60; n++) {
      const list = speeds({ ...spawn(env({ random }), CONFIG.scale.desktop), mode: "falling" }, 900, (i) => (i > 300 && i < 360 ? 1 : 0));
      list.slice(1).forEach((v, i) => {
        const inGust = i > 290 && i < 370;
        expect(Math.abs(v - list[i])).toBeLessThan(inGust ? 15 : 6);
      });
    }
  });
});

describe("changing direction", () => {
  it("never pauses: no ticket stays without turning, and none slows down much", () => {
    const random = seeded(61);
    const waits: number[] = [];
    const slowest: number[] = [];
    for (let n = 0; n < 60; n++) {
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
    expect(typical(waits)).toBeLessThan(0.5);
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

describe("wind", () => {
  it("is the same for both scroll directions, clamped, and gone about a second later", () => {
    expect(blowWind(0, 900, DT)).toBe(blowWind(0, -900, DT));
    let wind = 0;
    for (let i = 0; i < 60; i++) wind = blowWind(wind, 1e6, DT);
    expect(wind).toBeLessThanOrEqual(1);
    expect(wind).toBeGreaterThan(0.95);
    for (let i = 0; i < 60; i++) wind = blowWind(wind, 0, DT);
    expect(wind).toBeLessThan(0.06);
  });

  it("adds drift and leans tickets but never moves a ticket up", () => {
    const random = seeded(7);
    const calm = falling({ drift: 5 });
    const blown = { ...calm };
    advance(calm, 0.5, env());
    advance(blown, 0.5, env({ wind: 1 }));
    expect(blown.x).toBeGreaterThan(calm.x);
    expect(blown.angle).not.toBeCloseTo(calm.angle, 1);

    for (let n = 0; n < 50; n++) {
      const t = falling({ ...spawn(env({ random }), CONFIG.scale.desktop), mode: "falling" });
      for (let i = 0; i < 600; i++) {
        const y = t.y;
        const event = step(t, DT, env({ wind: random(), random }));
        if (event !== "respawn" && t.mode === "falling") expect(t.y).toBeGreaterThan(y);
      }
    }
  });
});

describe("leaving the screen", () => {
  it("respawns above the top when the footer is out of view", () => {
    const t = falling({ y: 2000 });
    expect(step(t, DT, env())).toBe("respawn");
    expect(t.y).toBeLessThan(0);
  });
});

describe("footer", () => {
  it("lets tickets fall on behind it, and drops them from the top again once they are out of sight", () => {
    const e = env({ edge: 600 });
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

describe("predict", () => {
  it("says where the ticket will be without moving it", () => {
    const t = falling();
    const before = { ...t };
    const next = predict(t, 0.15, env());
    expect(t).toEqual(before);
    expect(next.seconds).toBeCloseTo(0.15);
    advance(t, 0.15, env());
    expect(next.ticket.y).toBeCloseTo(t.y);
    expect(next.ticket.x).toBeCloseTo(t.x);
  });

  it("stops before a respawn, so a ticket is never drawn flying back up", () => {
    const t = falling({ y: 1000 });
    const next = predict(t, 30, env());
    expect(next.seconds).toBeLessThan(30);
    expect(next.ticket.y).toBeGreaterThanOrEqual(1000);
  });
});

describe("scatter", () => {
  it("starts with tickets already falling, from the top of the screen to the bottom", () => {
    const random = seeded(81);
    for (let n = 0; n < 50; n++) {
      const e = env({ random });
      const tickets = scatter(e, 8, CONFIG.scale.desktop);
      expect(tickets).toHaveLength(8);
      expect(tickets.every((t) => t.mode === "falling")).toBe(true);
      // One in every eighth of the height
      const rows = tickets.map((t) => Math.floor((t.y / e.height) * 8)).sort();
      expect(rows).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    }
  });
});
