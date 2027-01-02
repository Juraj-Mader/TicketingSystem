import {
  FONT,
  INK,
  K,
  clip,
  disc,
  drawOn,
  fill,
  g,
  gear,
  ink,
  line,
  lin,
  R,
  rad,
  rect,
  rng,
  rnd,
  rp,
  setFont,
  setRandom,
  sh,
  text,
} from "./art/kit";
import { ground, outside } from "./art/outside";
import {
  GEARS,
  ROOMS,
  bulbs,
  built,
  events,
  findBulbs,
  foyer,
  hall,
  help,
  mine,
  seatsFor,
  setShows,
  setWords,
  shell,
  venues,
} from "./art/rooms";
import { SETS } from "./art/sets";
import type { Room } from "@/lib/house";
import { advance, evenOut, fit, type Env, type Ticket } from "@/lib/ticketMotion";

// Draws the theatre on one canvas and moves the visitor through it. The drawings are in art/. The building and the stage
// are painted once into pictures. The canvases are drawn again only while something moves: standing still costs nothing.

export interface HouseShow {
  id: number;
  name: string;
  date: string;
  left: number;
  total: number;
}
export interface HungTicket {
  count: number;
  date: string;
}
interface Parts {
  // The sky and the mountains, the tickets falling in front of them, and the house
  sky: HTMLCanvasElement;
  tickets: HTMLElement;
  canvas: HTMLCanvasElement;
  root: HTMLElement;
  // The sheet of paper beside the room, and the sign under the stage
  paper: HTMLElement;
  marquee: HTMLElement;
}
interface Options {
  words: { yourTickets: string; tickets: string };
  shows: HouseShow[];
  room: Room | null;
  show: number | null;
  onReady: () => void;
}
export interface HouseControls {
  go(room: Room | null): void;
  // null closes the curtain
  play(show: number | null): void;
  setShows(shows: HouseShow[]): void;
  setTickets(tickets: HungTicket[]): void;
  // Lights up a room while the visitor points at it
  point(room: Room | null): void;
  close(): void;
}

type Box = readonly [x: number, y: number, w: number, h: number];
type Picture = HTMLCanvasElement | ImageBitmap;
// The world's point (x, y) is shown at (ox, oy) on the screen, at scale s
interface Camera {
  x: number;
  y: number;
  ox: number;
  oy: number;
  s: number;
}

const HOUSE: Box = [180, -110, 1640, 1510];
const STAGE: Box = [772, 320, 456, 266];
const FLOOR = 1396; // the lowest line of the world the camera shows
const NARROW = 900; // px, below this the paper lies under the picture; the same number is in house.css
const CURTAIN = 520; // ms
const TAU = Math.PI * 2;
const boxOf = (room: Room) => ROOMS[room] as unknown as Box;

// Tickets falling behind the house, on the home screen only
const TICKETS = { count: 6, scales: [0.19, 0.32] as const, colors: ["#ecdcb6", "#e8876d", "#a9bfa4", "#f0cd7e"] };
const ticketDrawing = (color: string) =>
  `<svg viewBox="-20 -11 40 22" width="100%" height="100%"><path d="M-19 -10H7A3 3 0 0 0 13 -10H19V10H13A3 3 0 0 0 7 10H-19Z" fill="${color}" stroke="#0c1512" stroke-width="1.1"/><path d="M10 -7V7" stroke="#0c1512" stroke-dasharray="1.6 2.4"/><path d="M-15 -4H2M-15 2H-4M-15 6H-1" stroke="#4a4a3a" stroke-width="1.8"/></svg>`;
const SLOW = 50; // ms a frame takes on a computer that should be spared the movement

function newCanvas(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(w);
  canvas.height = Math.ceil(h);
  return canvas;
}

// Paints a part of the world into a picture of its own
function bake(box: Box, scale: number, paint: () => void) {
  const canvas = newCanvas(box[2] * scale, box[3] * scale);
  const before = drawOn(canvas.getContext("2d"));
  g.scale(scale, scale);
  g.translate(-box[0], -box[1]);
  paint();
  drawOn(before);
  return canvas;
}

// A canvas may keep its drawing steps and repeat them on every use; a bitmap is only pixels, so moving it is cheap
async function toPixels(canvas: HTMLCanvasElement): Promise<Picture> {
  canvas.getContext("2d")?.getImageData(0, 0, 1, 1);
  const bitmap = await createImageBitmap(canvas);
  canvas.width = canvas.height = 0;
  return bitmap;
}

function makeGrain() {
  const canvas = newCanvas(180, 180);
  const q = canvas.getContext("2d")!;
  const data = q.createImageData(180, 180);
  const random = rng(5);
  for (let i = 0; i < data.data.length; i += 4) {
    data.data[i] = data.data[i + 1] = data.data[i + 2] = random() * 255;
    data.data[i + 3] = 26;
  }
  q.putImageData(data, 0, 0);
  return canvas;
}

const breathe = () => new Promise((resolve) => setTimeout(resolve, 0));
const easeInOut = (u: number, power: number) => (u < 0.5 ? (2 * u) ** power / 2 : 1 - (2 - 2 * u) ** power / 2);

// The curtain, from closed (0) to open (1)
function curtain(open: number) {
  clip(rp(772, 318, 456, 268), () => {
    for (const side of [-1, 1]) {
      const X = (k: number) => 1000 + side * (228 - k);
      const top = 232 - 132 * open;
      const mid = 232 - 172 * open;
      const low = 232 - 186 * open;
      const edge = `M${X(0)} 318H${X(top)}Q${X(top - 8 * open)} 420 ${X(mid)} ${470 - 10 * open}Q${X(low - 10 * open)} 500 ${X(low)} 590H${X(0)}Z`;
      fill(edge, "#8b2a1a");
      clip(edge, () => {
        for (let i = 0; i < 10; i++) {
          const a = i / 10;
          const b = (i + 1) / 10;
          const fold = `M${X(top * a)} 318Q${X((top - 8 * open) * a)} 420 ${X(mid * a)} ${470 - 10 * open}Q${X((low - 10 * open) * a)} 500 ${X(low * a)} 592H${X(low * b)}Q${X((low - 10 * open) * b)} 500 ${X(mid * b)} ${470 - 10 * open}Q${X((top - 8 * open) * b)} 420 ${X(top * b)} 318Z`;
          fill(fold, lin(X(top * a), 0, X(top * b), 0, "#571509", "#d2563a", "#a53622", "#571509"));
          ink(fold, 0.8, "rgba(30,6,3,.7)");
        }
        rect(770, 572, 460, 5, K.gold);
        rect(770, 579, 460, 3, K.brass2);
        for (let i = 770; i < 1230; i += 4) line(i, 577, i, 586, 1.2, i % 8 ? K.gold : K.brass2);
      });
      ink(edge, 1.4);
      // Tied back once it is open
      if (open > 0.7) {
        const y = 462;
        sh(
          `M${X(0)} ${y - 9}Q${X(mid * 0.6)} ${y + 12} ${X(mid + 5)} ${y - 4}V${y + 5}Q${X(mid * 0.6)} ${y + 22} ${X(0)} ${y}Z`,
          K.gold,
          1,
        );
        for (let i = 0; i < 5; i++) line(X(10 + i * 3), y + 8, X(9 + i * 3.6), y + 32, 1.3, i % 2 ? K.brass2 : K.gold);
      }
    }
    // The short curtain across the top
    const swag = (i: number) => 1230 - i * 76.7;
    let edge = "M770 318H1230V340";
    for (let i = 0; i < 6; i++) edge += `Q${swag(i) - 38} 386 ${swag(i + 1)} 340`;
    sh(edge + "Z", lin(0, 318, 0, 376, "#7a2014", "#d2563a", "#8b2a1a"), 1.3);
    for (let i = 0; i < 6; i++) {
      const a = swag(i);
      const b = swag(i + 1);
      for (let k = 1; k < 4; k++) ink(`M${a} ${340 - k * 6}Q${a - 38} ${386 - k * 13} ${b} ${340 - k * 6}`, 1, "rgba(50,10,5,.6)");
      ink(`M${a} 341Q${a - 38} 387 ${b} 341`, 4, K.brass2);
      ink(`M${a} 340Q${a - 38} 386 ${b} 340`, 2.4, K.gold);
      sh(`M${a - 4} 334h8l3 26h-14Z`, K.gold, 0.9);
    }
    rect(770, 318, 460, 7, K.brass2);
    line(770, 325, 1230, 325, 1.4, K.gold);
  });
}

export function openHouse({ sky, tickets, canvas, root, paper, marquee }: Parts, options: Options): HouseControls {
  const screen = canvas.getContext("2d");
  const behind = sky.getContext("2d", { alpha: false });
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const grain = makeGrain();
  const listening = new AbortController();

  let W = 0;
  let H = 0;
  let dpr = 1;
  let closed = false;
  let ready = false;
  let request = 0;
  let minutes: ReturnType<typeof setInterval> | undefined;

  let room = options.room;
  let pointed: Room | null = null;
  let shows = options.shows;
  let show = options.show;
  let hung: HungTicket[] = [];

  let housePicture: Picture;
  let houseScale = 1.5;
  let stageScale = 2;
  // Set and audience of the show that is on, and the same with the curtain drawn over it
  let stagePicture: HTMLCanvasElement;
  let hallPicture: HTMLCanvasElement | null = null;
  let sharp: { room: Room; scale: number; picture: Picture } | null = null;

  let open = 0;
  let swap: { start: number; from: number; phase: "closing" | "opening" } | null = null;

  let camera: Camera | null = null;
  let homeScale = 0.6;
  let walk: { from: Camera; to: Camera; start: number; time: number; dip: number } | null = null;

  const narrow = () => W < NARROW;

  // On a computer that can't keep up, the camera and the curtain skip their journeys and no tickets fall
  let slow = false;
  const still = () => slow || calm.matches;
  const times: number[] = [];
  function keepUp(ms: number) {
    times.push(ms);
    if (times.length < 7) return;
    const usual = times.sort((a, b) => a - b)[3];
    times.length = 0;
    if (usual < SLOW) return;
    slow = true;
    tickets.replaceChildren();
  }

  function grit(box: Box) {
    g.save();
    g.globalCompositeOperation = "overlay";
    g.fillStyle = g.createPattern(grain, "repeat")!;
    g.fillRect(...box);
    g.restore();
  }

  // ---------- Stage ----------
  function paintStage() {
    const on = shows.find((s) => s.id === show);
    stagePicture = bake(boxOf("hall"), stageScale, () => {
      if (on) {
        clip(rp(...STAGE), () => {
          g.save();
          g.translate(768, 322);
          g.scale(1.056, 1.056);
          const before = R;
          setRandom(rng(on.id));
          (SETS as Record<number, () => void>)[on.id]?.();
          setRandom(before);
          g.restore();
          rect(...STAGE, rad(1000, 470, 300, [0, "rgba(0,0,0,0)"], [0.7, "rgba(0,0,0,0)"], [1, "rgba(5,8,8,.5)"]));
          grit(STAGE);
        });
      }
      // Without a show every seat is empty
      seatsFor(on ?? { id: 1, left: 1, total: 1 });
    });
    hallPicture = null;
  }

  function drawHall() {
    const box = boxOf("hall");
    if (swap) {
      g.drawImage(stagePicture, ...box);
      curtain(open);
      return;
    }
    hallPicture ??= bake(box, stageScale, () => {
      g.drawImage(stagePicture, ...box);
      curtain(open);
    });
    g.drawImage(hallPicture, ...box);
  }

  function play(next: number | null) {
    if (next === show) return;
    show = next;
    if (!ready) return;
    if (still()) {
      paintStage();
      open = show === null ? 0 : 1;
      swap = null;
    } else if (swap?.phase !== "closing") {
      // A curtain that is already closing goes on: it will open to the newest choice
      swap = { start: performance.now(), from: open, phase: "closing" };
    }
    wake();
  }

  function stepCurtain(now: number) {
    if (!swap || now < swap.start) return;
    const time = swap.phase === "closing" ? CURTAIN * Math.max(0.15, swap.from) : CURTAIN * 1.25;
    const u = Math.min(1, (now - swap.start) / time);
    const k = easeInOut(u, 2);
    if (swap.phase === "closing") {
      open = swap.from * (1 - k);
      if (u < 1) return;
      paintStage();
      open = 0;
      swap = show === null ? null : { start: performance.now() + 140, from: 0, phase: "opening" };
    } else {
      open = k;
      if (u === 1) {
        swap = null;
        hallPicture = null;
      }
    }
  }

  // ---------- Camera ----------
  function destination(): Camera {
    // The part of the screen the picture has to itself
    const intro = narrow() && !room ? paper.getBoundingClientRect().bottom - root.getBoundingClientRect().top : 0;
    const free: Box = narrow()
      ? room
        ? [0, 0, W, H * 0.42]
        : [0, intro, W, W * 0.86]
      : room
        ? [0, 0, W - paper.offsetWidth - 40, H - 98]
        : [0, 0, W, H];
    const box: Box = room ? boxOf(room) : narrow() ? [215, -40, 1570, 1350] : [-60, -52, 2120, 1372];
    const margin = !room ? 1 : narrow() ? 0.97 : 0.88;
    const s = Math.min(2.5, Math.min(free[2] / box[2], free[3] / box[3]) * margin);
    const oy = free[1] + free[3] / 2;
    const middle = box[1] + box[3] / 2;
    // Never look below the ground
    const y = room ? Math.min(middle, FLOOR - ((narrow() ? free[3] : H) - oy) / s) : middle;
    return { x: box[0] + box[2] / 2, y, ox: free[0] + free[2] / 2, oy, s };
  }

  function move(jump = false) {
    if (!ready) return;
    const to = destination();
    if (!room) homeScale = to.s;
    if (!camera || jump || still()) {
      camera = to;
      arrive();
      return;
    }
    const distance = Math.hypot(to.x - camera.x, to.y - camera.y);
    // From room to room the camera steps back a little on the way
    const dip = room && camera.s > homeScale * 1.2 ? Math.min(0.3, distance / 2400) : 0;
    walk = { from: camera, to, start: performance.now(), time: Math.min(1300, 780 + distance * 0.55), dip };
    root.dataset.moving = "";
    wake();
  }

  function arrive() {
    walk = null;
    delete root.dataset.moving;
    placeMarquee();
    sharpen();
    placeTickets();
    wake();
  }

  function stepCamera(now: number) {
    if (!walk) return;
    const { from, to, start, time, dip } = walk;
    const u = Math.min(1, Math.max(0, (now - start) / time));
    const k = easeInOut(u, 3);
    const between = (key: keyof Camera) => from[key] + (to[key] - from[key]) * k;
    const s = Math.exp(Math.log(from.s) + (Math.log(to.s) - Math.log(from.s)) * k) * (1 - dip * Math.sin(Math.PI * k));
    camera = { x: between("x"), y: between("y"), ox: between("ox"), oy: between("oy"), s };
    if (u === 1) arrive();
  }

  // The sign with the show's name hangs under the stage. At home house.css knows its place.
  function placeMarquee() {
    if (!camera) return;
    marquee.style.setProperty("--x", `${(1000 - camera.x) * camera.s + camera.ox}px`);
    marquee.style.setProperty("--y", `${(617 - camera.y) * camera.s + camera.oy}px`);
    marquee.style.setProperty("--w", `${Math.min(W - 16, 560 * camera.s)}px`);
  }

  // Standing still in a room: paint it again at the screen's full sharpness
  function sharpen() {
    const here = room;
    if (!here || !camera) return;
    const scale = Math.min(3.4, camera.s * dpr);
    if (scale <= houseScale * 1.25 || (sharp?.room === here && sharp.scale >= scale * 0.95)) return;
    setTimeout(async () => {
      if (closed || room !== here || walk) return;
      const picture = await toPixels(
        bake(boxOf(here), scale, () =>
          clip(rp(...boxOf(here)), () => {
            painters[here]();
            grit(boxOf(here));
          }),
        ),
      );
      sharp = { room: here, scale, picture };
      wake();
    }, 60);
  }

  // ---------- Falling tickets ----------
  // Each is an element of its own, so moving them doesn't draw the picture again
  const env: Env = { width: 0, height: 0, random: Math.random };
  const falling: Ticket[] = [];
  env.others = falling;
  let evened = 0;
  let fallRequest = 0;
  let fell = 0;

  function placeTickets() {
    if (room || still()) return;
    if (env.width !== W / homeScale || env.height !== H / homeScale) {
      env.width = W / homeScale;
      env.height = H / homeScale;
      falling.length = 0;
      fit(falling, env, TICKETS.count, TICKETS.scales);
    }
    if (tickets.childElementCount === 0)
      tickets.innerHTML = falling.map((_, i) => `<i>${ticketDrawing(TICKETS.colors[i % 4])}</i>`).join("");
    if (!fallRequest) {
      fell = performance.now();
      fallRequest = requestAnimationFrame(fall);
    }
  }

  function fall(now: number) {
    fallRequest = 0;
    if (closed || room || still()) return;
    fallRequest = requestAnimationFrame(fall);
    // On a phone the list of rooms may cover the picture
    if (narrow() && window.scrollY > H) return void (fell = now);
    const ms = now - fell;
    // 60 to 72 steps a second look smooth, also on a faster screen
    if (ms < 12) return;
    fell = now;
    if (ms < 1500 && !walk && !swap) keepUp(ms);
    const seconds = Math.min(0.1, ms / 1000);
    evened += seconds;
    if (evened > 0.1) {
      evenOut(falling, evened, env.height, env.height * 0.75, TICKETS.count * 0.75);
      evened = 0;
    }
    falling.forEach((t, i) => {
      advance(t, seconds, env, TICKETS.scales);
      const element = tickets.children[i] as HTMLElement | undefined;
      if (!element) return;
      const width = `${Math.round((40 * 210 * t.scale * homeScale) / 38)}px`;
      if (element.style.width !== width) element.style.width = width;
      const rad = Math.PI / 180;
      element.style.transform = `translate(${(t.x * homeScale).toFixed(2)}px,${(t.y * homeScale).toFixed(2)}px) translate(-50%,-50%) rotate(${t.angle.toFixed(2)}deg) scale(${Math.cos(t.tipY * rad).toFixed(3)},${Math.cos(t.tipX * rad).toFixed(3)})`;
    });
  }

  // ---------- Things that change ----------
  function drawDetails() {
    // The tower clock shows the real time
    const now = new Date();
    const minute = (now.getMinutes() / 60) * TAU;
    const hour = (((now.getHours() % 12) + now.getMinutes() / 60) / 12) * TAU;
    line(1622, 256, 1622 + Math.sin(hour) * 11, 256 - Math.cos(hour) * 11, 2.6);
    line(1622, 256, 1622 + Math.sin(minute) * 18, 256 - Math.cos(minute) * 18, 1.7);
    disc(1622, 256, 2, K.stamp, 0.5);
    // The visitor's own tickets on their hooks
    hung.slice(0, 6).forEach((ticket, i) => {
      g.save();
      g.translate(1438 + (i % 2) * 44, 473 + Math.floor(i / 2) * 40);
      g.rotate(Math.sin(i * 2 + 1) * 0.05);
      line(0, -6, 0, 2, 1);
      sh("M-13 1H13V12A2.4 2.4 0 0 0 13 17V29H-13V17A2.4 2.4 0 0 0 -13 12Z", K.paper, 1);
      rect(-13, 1, 26, 5, K.stamp);
      text(`×${ticket.count}`, 0, 17, 8.5, INK);
      text(ticket.date, 0, 25.5, 6, K.stamp2, { max: 23 });
      g.restore();
    });
  }

  // Painted into the house: the lit bulbs of the big sign, and the machine room's gears and glass pipe
  function paintLights() {
    g.save();
    g.globalCompositeOperation = "screen";
    for (const [x, y] of bulbs as [number, number][]) {
      g.fillStyle = "rgba(255,226,150,.4)";
      g.beginPath();
      g.arc(x, y, 5.6, 0, TAU);
      g.fill();
    }
    g.restore();
  }
  function paintMachines() {
    built();
    for (const [x, y, r, teeth, color, speed] of GEARS as [number, number, number, number, string, number][])
      gear(x, y, r, teeth, color, 1.65 * speed);
    for (const x of [880, 990]) {
      sh(rnd(x - 13, 1147, 26, 12, 5), lin(0, 1147, 0, 1159, "#fff3d2", K.gold, K.brass2), 1.1);
      rect(x - 6, 1149, 12, 8, K.stamp);
    }
  }

  // Everything but the room the visitor is in, or points at, goes darker
  let darkness = 0;
  let lit: Box | null = null;
  // Says whether it is still changing
  function drawDark(seconds: number): boolean {
    const target = room ?? (narrow() ? null : pointed);
    if (target) lit = boxOf(target);
    const goal = room ? 0.52 : target ? 0.4 : 0;
    darkness += (goal - darkness) * (still() ? 1 : 1 - Math.exp(-seconds * 12));
    if (Math.abs(goal - darkness) < 0.01) darkness = goal;
    if (darkness === 0 || !lit) return darkness !== goal;
    const around = new Path2D();
    around.rect(-1600, -900, 5200, 3400);
    around.rect(...lit);
    g.fillStyle = `rgba(5,11,12,${darkness})`;
    g.fill(around, "evenodd");
    g.strokeStyle = `rgba(240,205,126,${darkness})`;
    g.lineWidth = 2.4;
    g.strokeRect(...lit);
    return darkness !== goal;
  }

  let last = 0;
  // Asks for the picture to be drawn again; it goes on by itself until nothing moves any more
  function wake() {
    if (request || !ready || closed) return;
    last = 0;
    request = requestAnimationFrame(frame);
  }

  function frame(now: number) {
    const ms = last ? now - last : 0;
    last = now;
    if (ms > 0 && ms < 1500 && (walk || swap)) keepUp(ms);
    if (slow && walk) walk.start = -Infinity;
    stepCamera(now);
    stepCurtain(now);
    request = draw(Math.min(0.1, ms / 1000)) || walk || swap ? requestAnimationFrame(frame) : 0;
  }

  // Says whether something is still changing
  function draw(seconds: number): boolean {
    if (!camera) return false;
    const { x, y, ox, oy, s } = camera;
    // The mountains move a little less than the house, which gives depth
    const far = homeScale * (s / homeScale) ** 0.72;
    const farX = 1000 + (x - 1000) * 0.9;
    const farY = 634 + (y - 634) * 0.9;
    drawOn(behind);
    g.setTransform(far * dpr, 0, 0, far * dpr, (ox - farX * far) * dpr, (oy - farY * far) * dpr);
    outside();

    drawOn(screen);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.setTransform(s * dpr, 0, 0, s * dpr, (ox - x * s) * dpr, (oy - y * s) * dpr);
    g.imageSmoothingQuality = "medium";
    ground();
    g.drawImage(housePicture, ...HOUSE);
    if (sharp && sharp.room === room && !walk) g.drawImage(sharp.picture, ...boxOf(sharp.room));
    drawHall();
    drawDetails();
    return drawDark(seconds);
  }

  // ---------- Opening ----------
  const painters: Record<Room, () => void> = { hall, venues, mine, events, help, built: paintMachines, foyer };

  function measure() {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = sky.width = Math.round(W * dpr);
    canvas.height = sky.height = Math.round(H * dpr);
  }

  // Paints in short turns, so the page can answer the visitor in between
  async function paintAll() {
    setFont(getComputedStyle(root).getPropertyValue("--font-martian").trim() || "monospace");
    await Promise.all([document.fonts.load(`800 60px ${FONT}`), document.fonts.load(`700 60px ${FONT}`, "Hodinářova Trenčín")]).catch(
      () => {},
    );
    if (closed) return;
    measure();
    findBulbs();
    houseScale = narrow() ? 1.05 : 1.5;
    stageScale = narrow() ? 1.5 : Math.min(2.4, 1.5 * dpr);

    const house = bake(HOUSE, houseScale, () => {});
    const turns: (() => void)[] = [
      () => {
        shell();
        paintLights();
      },
    ];
    for (const key of ["foyer", "built", "hall", "venues", "mine", "events", "help"] as const) {
      turns.push(() => {
        clip(rp(...boxOf(key)), painters[key]);
        ink(rp(...boxOf(key)), 2);
      });
    }
    turns.push(() => {
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = g.createPattern(grain, "repeat")!;
      g.globalAlpha = 0.55;
      g.fillRect(...HOUSE);
    });
    for (const paint of turns) {
      await breathe();
      if (closed) return;
      setShows(shows);
      setWords(options.words);
      const before = drawOn(house.getContext("2d"));
      paint();
      drawOn(before);
    }
    housePicture = await toPixels(house);
    if (closed) return;
    paintStage();
    open = still() && show !== null ? 1 : 0;

    ready = true;
    move(true);
    draw(1);
    options.onReady();
    if (!still() && show !== null) swap = { start: performance.now() + 500, from: 0, phase: "opening" };
    // The minute hand
    minutes = setInterval(wake, 60_000);
  }

  const resized = new ResizeObserver(() => {
    if (!ready || (canvas.clientWidth === W && canvas.clientHeight === H)) return;
    measure();
    move(true);
  });
  resized.observe(canvas);
  calm.addEventListener("change", () => ((sharp = null), tickets.replaceChildren(), move(true)), { signal: listening.signal });
  void paintAll();

  return {
    go(next) {
      if (next === room) return;
      room = next;
      pointed = null;
      tickets.hidden = room !== null;
      move();
    },
    play,
    setShows(next) {
      const before = shows.find((s) => s.id === show)?.left;
      shows = next;
      if (ready && !swap && shows.find((s) => s.id === show)?.left !== before) paintStage();
      wake();
    },
    setTickets(next) {
      hung = next;
      wake();
    },
    point(next) {
      pointed = next;
      wake();
    },
    close() {
      closed = true;
      cancelAnimationFrame(request);
      cancelAnimationFrame(fallRequest);
      clearInterval(minutes);
      tickets.replaceChildren();
      resized.disconnect();
      listening.abort();
    },
  };
}
