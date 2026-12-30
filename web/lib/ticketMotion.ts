// The motion of the falling tickets, without React or the DOM so it can be tested.
// Units: px on the page, seconds and degrees. A positive angle turns clockwise, so the right side is the low one.

type Range = readonly [min: number, max: number];

export const CONFIG = {
  count: { desktop: 7, mobile: 3 }, // per screenful of page; mobile = below Tailwind's md
  width: 210, // px, before scaling
  aspect: 2.05, // Ticket3D's width / height
  scale: { desktop: [0.42, 0.75] as Range, mobile: [0.36, 0.55] as Range },
  delay: [0, 1.2] as Range, // s a ticket waits above the page before it falls again
  fall: [42, 96] as Range, // px/s when fully tilted
  levelFall: 0.8, // share of the fall speed left when level
  drift: [4, 16] as Range, // px/s, to a random side
  slide: [45, 90] as Range, // px/s toward the low side when fully tilted
  glide: 0.6, // s the slide takes to follow the tilt, so a ticket glides on through a turn
  turning: {
    rest: 12, // degrees a ticket's resting angle may be off level or upright; it sways around that and never turns over
    hold: [1.4, 1.75] as Range, // how strongly it is drawn back there
    swing: [15, 19.5] as Range, // degrees; smaller swings grow to this and bigger ones shrink, so none dies out
    drag: [0.95, 2.1] as Range, // 1/s, how soon it gets back to that
    air: [24, 44] as Range, // degrees/s², the push of the air on it
    pace: [0.55, 0.95] as Range, // how quickly that push changes
  },
  start: 25, // degrees off its resting angle a ticket may start
  flutter: [8, 30] as Range, // degrees a ticket tips toward and away from the viewer
  inertia: 0.3, // s a ticket takes to turn back at the side of the page
  opacity: 0.15, // the same everywhere; higher makes the text in front of tickets harder to read
  appear: 0.8, // s the tickets take to fade in when the page opens
  even: { strength: 0.6, most: 0.4, time: 1.5 }, // tickets speed up or slow down by up to `most`, over `time` s, to fill gaps
  spread: 8, // places tried for a new ticket; the one farthest from the others wins
  sidePull: 60, // px/s back toward the screen for a ticket hanging over its side
  step: 1 / 60, // s, the simulation's step
  fps: 60, // drawings a second at most; screens with 120 Hz draw every second frame
  update: 0.1, // s between checks of how evenly the tickets are spread
  longest: 0.15, // s of movement made up at most after a late frame
  reach: 0.5, // screens drawn above and below the visible part, ready for scrolling
  density: 2, // canvas pixels per CSS pixel at most; more can't be seen on something this faint
} as const;

// How a ticket likes to fall. flat: long side horizontal; upright: long side vertical
const STYLES = ["flat", "upright"] as const;

export interface Ticket {
  style: (typeof STYLES)[number];
  mode: "waiting" | "falling";
  scale: number;
  x: number;
  y: number;
  delay: number;
  fall: number;
  // Share of its fall speed, a little more or less than 1 to even out the page
  hurry: number;
  drift: number;
  slide: number;
  // Sideways speed from sliding, px/s
  glide: number;
  hold: number;
  swing: number;
  drag: number;
  air: number;
  pace: number;
  // Seconds in the air, and where in the ever-changing air it started
  age: number;
  seed: number;
  // The angle it sways around, the angle it has now, and how fast that changes
  rest: number;
  angle: number;
  turning: number;
  // Tipping toward and away from the viewer: how far, and the angles shown
  flutter: number;
  tipX: number;
  tipY: number;
  // Sideways speed from drift, px/s
  push: number;
}

export interface Env {
  width: number;
  // The page's height down to the footer
  height: number;
  random: () => number;
  // The tickets on the page, so a new one starts away from them
  others?: readonly Ticket[];
}

const RAD = Math.PI / 180;
const between = ([min, max]: Range, random: () => number) => min + (max - min) * random();
const side = (random: () => number) => (random() < 0.5 ? -1 : 1);
// Share of the way to a target covered in dt; the same at any frame rate
const ease = (dt: number, time: number) => 1 - Math.exp(-dt / time);
const wrap = (deg: number) => deg - 360 * Math.round(deg / 360);

// Which side is low and by how much: -1 (left) to 1 (right), 0 when level. Works upside down too.
export const lean = (angle: number) => Math.sin(2 * angle * RAD);

const width = (t: Ticket) => CONFIG.width * t.scale;
const extent = (t: Ticket, along: number, across: number) =>
  (width(t) * Math.abs(along) + (width(t) / CONFIG.aspect) * Math.abs(across)) / 2;
const halfHeight = (t: Ticket) => extent(t, Math.sin(t.angle * RAD), Math.cos(t.angle * RAD));
const radius = (scale: number) => (CONFIG.width * scale * Math.hypot(1, 1 / CONFIG.aspect)) / 2;

// Air: a smooth value around -1 to 1 that wanders and never repeats. Each channel is a separate current.
function air(t: Ticket, channel: number) {
  const at = t.age * t.pace;
  const from = t.seed * (channel + 1);
  return (Math.sin(at + from) + Math.sin(at * 1.618 + from * 2.3) + 0.7 * Math.sin(at * 2.414 + from * 3.7)) / 1.9;
}

function tip(t: Ticket) {
  t.tipX = t.flutter * air(t, 1);
  t.tipY = t.flutter * air(t, 2);
}

// The way of falling fewest others have
function pickStyle({ random, others = [] }: Pick<Env, "random" | "others">) {
  const used = STYLES.map((style) => others.filter((o) => o.style === style).length);
  const free = STYLES.filter((_, i) => used[i] === Math.min(...used));
  return free[Math.floor(random() * free.length)];
}

// Of a few random places, the one farthest from the other tickets
function startX({ width, random, others = [] }: Pick<Env, "width" | "random" | "others">, margin: number, y: number) {
  let best = 0;
  let bestGap = -1;
  for (let i = 0; i < CONFIG.spread; i++) {
    const x = between([margin, Math.max(margin, width - margin)], random);
    const gap = Math.min(width * 2, ...others.map((o) => Math.hypot(o.x - x, o.y - y)));
    if (gap > bestGap) [best, bestGap] = [x, gap];
  }
  return best;
}

// A new ticket: waiting above the page, or already falling at a given height
export function spawn(env: Pick<Env, "width" | "random" | "others">, scales: Range, height?: number): Ticket {
  const { random } = env;
  const scale = between(scales, random);
  const y = height ?? -radius(scale) - 10;
  const drift = between(CONFIG.drift, random) * side(random);
  const style = pickStyle(env);
  // Either way up
  const rest = (style === "upright" ? 90 : 0) + (random() < 0.5 ? 180 : 0) + CONFIG.turning.rest * (random() * 2 - 1);
  const ticket: Ticket = {
    style,
    mode: height === undefined ? "waiting" : "falling",
    scale,
    x: startX(env, radius(scale) / 2, y),
    y,
    delay: between(CONFIG.delay, random),
    fall: between(CONFIG.fall, random),
    hurry: 1,
    drift,
    push: drift,
    slide: between(CONFIG.slide, random),
    glide: 0,
    hold: between(CONFIG.turning.hold, random),
    swing: between(CONFIG.turning.swing, random),
    drag: between(CONFIG.turning.drag, random),
    air: between(CONFIG.turning.air, random),
    pace: between(CONFIG.turning.pace, random),
    age: 0,
    seed: random() * 1000,
    rest,
    angle: wrap(rest + CONFIG.start * (random() * 2 - 1)),
    turning: 0,
    flutter: between(CONFIG.flutter, random),
    tipX: 0,
    tipY: 0,
  };
  tip(ticket);
  return ticket;
}

// Fits the tickets to a page that has just opened, grown or got shorter (its height was `from`): spreads new ones over
// the new part and drops those below the end. The others keep falling as they were.
export function fit(tickets: Ticket[], env: Pick<Env, "width" | "height" | "random">, count: number, scales: Range, from = 0) {
  for (let i = tickets.length - 1; i >= 0; i--) if (tickets[i].y > env.height) tickets.splice(i, 1);
  const missing = env.height > from ? Math.max(0, count - tickets.length) : 0;
  const rows = Array.from({ length: missing }, (_, i) => i);
  while (rows.length > 0) {
    const [row] = rows.splice(Math.floor(env.random() * rows.length), 1);
    tickets.push(spawn({ ...env, others: tickets }, scales, from + ((row + env.random()) / missing) * (env.height - from)));
  }
}

// Tickets fall at different speeds, so they would bunch up in time. Each one hurries a little away from tickets close
// above it and holds back from those close below. Past the ends of the page it counts the tickets that would be there.
export function evenOut(tickets: Ticket[], seconds: number, height: number, screen: number, perScreen: number) {
  const beyond = (distance: number) => (perScreen * Math.max(0, 1 - distance / screen) ** 2) / 2;
  for (const t of tickets) {
    let push = beyond(t.y) - beyond(height - t.y);
    for (const o of tickets) {
      const above = t.y - o.y;
      if (o !== t && Math.abs(above) < screen) push += Math.sign(above) * (1 - Math.abs(above) / screen);
    }
    const { strength, most, time } = CONFIG.even;
    t.hurry += (1 + Math.max(-most, Math.min(most, push * strength)) - t.hurry) * ease(seconds, time);
  }
}

// How the turning speeds up or slows down, degrees/s². The ticket is pushed, it isn't placed: it has momentum, so
// every movement grows out of the one before.
function turn(t: Ticket) {
  // The hold on it loosens and tightens, and its swings grow and shrink, so no two are alike
  const hold = t.hold * (1 + 0.3 * air(t, 3));
  const swing = t.swing * (1 + 0.25 * air(t, 4));
  const off = wrap(t.angle - t.rest);
  const size = Math.hypot(off, t.turning / hold) / swing;
  const drag = t.drag * Math.min(2, size * size - 1);
  return t.air * air(t, 0) - hold * hold * off - drag * t.turning;
}

// Moves one ticket by dt. Says when it was put somewhere else: "respawn" above the page, "wrap" on its other side.
export function step(t: Ticket, dt: number, env: Env, scales: Range = CONFIG.scale.desktop): "respawn" | "wrap" | undefined {
  if (t.mode === "waiting") {
    t.delay -= dt;
    if (t.delay > 0) return;
    t.mode = "falling";
  }

  // The tilt decides where the ticket slides and how fast it falls
  t.age += dt;
  t.turning += turn(t) * dt;
  t.angle = wrap(t.angle + t.turning * dt);
  tip(t);
  const tilted = lean(t.angle);
  const r = radius(t.scale);
  const inward = t.x < r ? 1 : t.x > env.width - r ? -1 : 0;
  if (inward) t.drift = inward * Math.abs(t.drift);
  const push = t.drift + inward * CONFIG.sidePull;
  t.push += (push - t.push) * ease(dt, CONFIG.inertia);
  t.glide += (t.slide * tilted - t.glide) * ease(dt, CONFIG.glide);
  t.x += (t.glide + t.push) * dt;
  t.y += t.fall * t.hurry * (CONFIG.levelFall + (1 - CONFIG.levelFall) * tilted * tilted) * dt;

  // Out on one side, back in on the other
  if (t.x < -r || t.x > env.width + r) {
    t.x = t.x < 0 ? env.width + r : -r;
    return "wrap";
  }

  // Out of sight behind the footer: back to the top as a new ticket
  if (t.y - halfHeight(t) > env.height) {
    Object.assign(t, spawn(env, scales));
    return "respawn";
  }
}

// Moves one ticket by any amount of time
export function advance(t: Ticket, seconds: number, env: Env, scales?: Range) {
  for (let left = seconds; left > 1e-6; left -= CONFIG.step) step(t, Math.min(left, CONFIG.step), env, scales);
}
