import {
  g,
  FONT,
  INK,
  K,
  R,
  setRandom,
  seed,
  rr,
  pick,
  TAU,
  mix,
  dk,
  lt,
  lin,
  rad,
  fill,
  ink,
  sh,
  rect,
  box,
  line,
  disc,
  oval,
  clip,
  rp,
  rnd,
  at,
  glow,
  hatch,
  text,
  masonry,
  planks,
  wallpaper,
  wainscot,
  cornice,
  shade,
  picture,
  sconce,
  plant,
  chandelier,
  limb,
  person,
} from "./kit";
import { SETS } from "./sets";
// The building, cut open. World units; the street is at y = ST (1060).
const ROOMS = {
  hall: [620, 250, 760, 500],
  venues: [262, 400, 338, 350],
  mine: [1400, 400, 338, 350],
  events: [262, 775, 438, 275],
  help: [1300, 775, 438, 275],
  built: [620, 1115, 760, 185],
  foyer: [720, 775, 560, 275],
};
// What the drawing shows of the site: the shows on the posters and the painted words in the visitor's language
let shows = [],
  words = { yourTickets: "", tickets: "" };
function setShows(list) {
  shows = list;
}
function setWords(w) {
  words = w;
}

function slates(x, y, w, h, c) {
  for (let j = 0, q = 0; j < h; j += 8, q++)
    for (let i = x - (q % 2 ? 6 : 0); i < x + w; i += 12)
      sh(`M${i} ${y + j}h12v5q-6 7 -12 0Z`, mix(c, pick(["#0a1210", "#fff1cf"]), rr(0, 0.2)), 0.5, "rgba(5,12,10,.75)");
}
function urn(x, y, s = 1) {
  at(x, y, s, () => {
    sh("M-9 0H9V-5H-9ZM-3 -5H3V-10H-3Z", K.cream, 1);
    sh("M-3 -10C-14 -16 -13 -28 -8 -31H8C13 -28 14 -16 3 -10Z", lin(-12, 0, 12, 0, lt(K.cream, 0.2), K.cream, "#8f7a55"), 1);
    line(-10, -24, 10, -24, 0.8);
    sh("M-5 -31Q-8 -40 0 -48Q8 -40 5 -31Z", K.gold, 0.9);
  });
}
function statue(x, y, d = 1) {
  at(
    x,
    y,
    0.62,
    () => {
      const c = "#cdbd98";
      box(-13, -8, 26, 8, c, 1.4);
      sh("M-7 -80Q-12 -60 -8 -52Q-17 -30 -15 -8Q0 -4 14 -8Q16 -30 7 -52Q11 -66 7 -80Z", lin(-14, 0, 14, 0, lt(c, 0.25), c, "#83734f"), 1.4);
      for (const k of [-8, -2, 5, 10]) ink(`M${k * 0.4} -52Q${k} -30 ${k} -9`, 0.9, "rgba(60,45,25,.7)");
      limb(
        [
          [7, -74],
          [17, -86],
          [16, -106],
        ],
        5,
        c,
        1,
        c,
      );
      limb(
        [
          [-7, -74],
          [-14, -60],
          [-4, -52],
        ],
        5,
        c,
        1,
        c,
      );
      disc(0, -90, 7, c, 1.2);
      ink("M-6 -94Q0 -101 7 -93", 2.4, "#a8966c");
      ink("M9 -128C2 -118 8 -108 16 -106C24 -108 30 -118 23 -128M12 -126V-108M16 -127V-107M20 -126V-108", 1.6, K.brass2);
    },
    0.62 * d,
  );
}
function dormer(x, y) {
  sh(`M${x - 17} ${y}V${y - 30}Q${x} ${y - 50} ${x + 17} ${y - 30}V${y}Z`, K.cream, 1.2);
  disc(x, y - 20, 10.5, "#ffd98a", 1.2);
  line(x, y - 30, x, y - 10, 1);
  line(x - 10, y - 20, x + 10, y - 20, 1);
  sh(`M${x - 22} ${y - 28}Q${x} ${y - 56} ${x + 22} ${y - 28}Q${x} ${y - 46} ${x - 22} ${y - 28}Z`, "#33564a", 1.1);
  glow(x, y - 20, 34, K.lamp, 0.4);
}

function shell() {
  seed(101);
  // cut walls: masonry, with stone outside
  for (const [x, y, w, h] of [
    [240, 380, 1520, 695],
    [598, 210, 804, 560],
  ])
    masonry(x, y, w, h, "#a98f68");
  masonry(596, 1075, 808, 248, "#7d6a52", 30, 14);
  for (const [x, y, h] of [
    [240, 380, 680],
    [1738, 380, 680],
    [598, 212, 190],
    [1380, 212, 190],
  ]) {
    for (let j = 0; j < h; j += 24)
      box(x - (x < 1000 && x > 300 ? 0 : x < 1000 ? 5 : 0), y + j, 27, 22, mix("#d6c199", "#8f7a55", R() * 0.5), 0.8);
  }
  // floors: beams and boards
  for (const [x, y, w] of [
    [240, 750, 1520],
    [596, 1050, 808],
    [240, 1050, 360],
    [1400, 1050, 360],
  ]) {
    rect(x, y, w, 25, "#3a2616");
    planks(x, y, w, 6, K.wood, 1);
    for (let i = x + 6; i < x + w - 12; i += 26) box(i, y + 8, 13, 13, lin(i, y, i + 13, y + 13, K.wood, K.wood2), 0.7);
    line(x, y, x + w, y, 1.2);
    line(x, y + 25, x + w, y + 25, 1.2);
  }
  // centre roof
  sh("M584 212L640 112H1360L1416 212Z", "#2f5147", 1.6);
  clip("M584 212L640 112H1360L1416 212Z", () => {
    slates(580, 112, 840, 104, "#3f6a5c");
    rect(580, 112, 840, 104, lin(0, 112, 0, 212, "rgba(240,190,120,.18)", "rgba(5,12,10,.4)"));
  });
  ink("M584 212L640 112H1360L1416 212Z", 1.6);
  for (const x of [700, 800, 1200, 1300]) dormer(x, 200);
  cornice(630, 102, 740, 12);
  for (let i = 640; i < 1364; i += 13) ink(`M${i} 102V92M${i - 4} 96L${i} 88L${i + 4} 96`, 1.1, "#263d35");
  // pediment with masks
  sh("M880 212L1000 140L1120 212Z", lin(0, 140, 0, 212, "#f2e2bb", "#c3a976"), 1.5);
  ink("M900 206L1000 148L1100 206Z", 1);
  mask(972, 190, 0.9, 1);
  mask(1028, 190, 0.9, 0);
  for (const s of [-1, 1]) ink(`M${1000 + s * 48} 196q${s * 14} -14 ${s * 22} 2q${s * 8} -6 ${s * 14} 4`, 1.6, K.brass2);
  cornice(576, 206, 848, 20);
  urn(596, 206, 0.9);
  urn(1404, 206, 0.9);
  statue(652, 104, 1);
  statue(1348, 104, -1);
  // wing roofs with a dome each
  for (const s of [-1, 1]) {
    const X = (k) => 1000 + s * k;
    const q = `M${X(402)} 384V322H${X(700)}L${X(772)} 384Z`;
    sh(q, "#2f5147", 1.5);
    clip(q, () => {
      slates(Math.min(X(402), X(772)), 320, 372, 66, "#3f6a5c");
      rect(Math.min(X(402), X(772)), 320, 372, 66, lin(0, 320, 0, 386, "rgba(240,190,120,.16)", "rgba(5,12,10,.4)"));
    });
    ink(q, 1.5);
    dormer(X(475), 374);
    // drum + dome
    const c = X(622);
    box(c - 66, 304, 132, 78, lin(c - 66, 0, c + 66, 0, "#e9d6ab", "#c0a878", "#7c6a4a"), 1.4);
    for (let i = -2; i < 3; i++) {
      const u = c + i * 25;
      sh(`M${u - 7} 372V338Q${u} 326 ${u + 7} 338V372Z`, s < 0 || i % 2 ? "#ffd98a" : "#20302a", 1);
      line(u, 331, u, 372, 0.8);
      line(u - 7, 350, u + 7, 350, 0.8);
      box(u + 9, 322, 6, 54, "#e9d6ab", 0.7);
    }
    cornice(c - 74, 296, 148, 12);
    sh(
      `M${c - 66} 297C${c - 68} 236 ${c - 34} 212 ${c} 206C${c + 34} 212 ${c + 68} 236 ${c + 66} 297Z`,
      lin(c - 66, 0, c + 66, 0, "#7fb09a", "#4b8371", "#22443b"),
      1.6,
    );
    for (let i = -4; i <= 4; i++) ink(`M${c + i * 15.6} 297C${c + i * 16} 250 ${c + i * 8} 222 ${c} 206`, 0.9, "rgba(8,22,18,.6)");
    clip(rp(c + 10, 206, 60, 92), () => hatch(c + 10, 206, 60, 92, 4, 0.25));
    if (s < 0) {
      g.save();
      g.translate(c - 10, 240);
      g.rotate(-0.62);
      box(-8, -10, 70, 17, lin(0, -10, 0, 8, K.gold, K.brass2), 1.3);
      box(60, -13, 16, 23, K.brass, 1.3);
      box(-26, -6, 20, 9, K.brass2, 1.1);
      g.restore();
      sh(`M${c - 26} 262Q${c - 6} 226 ${c + 18} 232L${c + 8} 262Z`, "#14231e", 1.1);
    } else {
      disc(c, 256, 27, "#8a6429", 1.4);
      disc(c, 256, 23, "#fff3d2", 1.1);
      for (let i = 0; i < 12; i++) {
        const t = (i / 12) * TAU;
        line(c + Math.cos(t) * 18, 256 + Math.sin(t) * 18, c + Math.cos(t) * 21.5, 256 + Math.sin(t) * 21.5, 1.4);
      }
      glow(c, 256, 60, "#fff1cf", 0.35);
    }
    if (s > 0) {
      sh(`M${c - 9} 208h18v-22h-18Z`, K.cream, 1);
      sh(`M${c - 12} 186Q${c} 160 ${c + 12} 186Z`, "#4b8371", 1.1);
      line(c, 172, c, 150, 1.6);
      ink(`M${c} 152h20l-6 5l6 5h-20`, 1);
      fill(`M${c} 152h20l-6 5l6 5h-20Z`, K.stamp);
    } else {
      line(c, 206, c, 176, 1.6);
      disc(c, 184, 4, K.gold, 1);
      ink(`M${c - 10} 178h20M${c - 7} 174l-4 4l4 4`, 1.2);
    }
    cornice(Math.min(X(396), X(778)), 378, 382, 20);
    urn(X(766), 378, 0.75);
  }
  for (const [x, y] of [
    [430, 322],
    [1530, 322],
  ]) {
    masonry(x, y - 58, 30, 60, "#8d5a42", 10, 6);
    ink(rp(x, y - 58, 30, 60), 1.2);
    box(x - 4, y - 64, 38, 8, "#5f3a2b", 1.1);
    for (const k of [6, 16, 25]) box(x + k - 3, y - 76, 7, 13, "#a5543a", 0.8);
  }
  // foundations meet the street
  for (let i = 236; i < 1764; i += 40) box(i, 1052, 40, 24, mix("#8c8067", "#5d5646", R()), 1);
  sign(0);
}
function mask(x, y, s, happy) {
  at(x, y, s, () => {
    sh("M-13 -14Q0 -20 13 -14Q15 6 0 15Q-15 6 -13 -14Z", happy ? K.gold : "#e8dcc0", 1.2);
    for (const k of [-1, 1]) sh(`M${k * 2.5} -6q${k * 4} -5 ${k * 8} 0q${k * -4} 3 ${k * -8} 0Z`, INK, 0.5);
    sh(happy ? "M-7 3Q0 6 7 3Q5 11 0 11Q-5 11 -7 3Z" : "M-7 9Q-5 2 0 2Q5 2 7 9Q0 5 -7 9Z", INK, 0.6);
    ink("M0 -4L-1.6 1H1.6", 0.9);
    ink(`M-13 -12q-8 6 -6 20M13 -12q8 6 6 20`, 1.6, K.stamp);
  });
}
/** @type {[number, number][]} */
let bulbs = [];
function sign() {
  const s = "PERFORA";
  for (const x of [720, 810, 905, 1000, 1095, 1190, 1280]) {
    line(x, 100, x, 64, 3);
    line(x, 100, x + 18, 76, 1.6);
    line(x, 100, x - 18, 76, 1.6);
  }
  line(690, 84, 1310, 84, 4);
  line(690, 84, 1310, 84, 2, "#4d6b5c");
  g.save();
  g.font = `800 122px ${FONT}`;
  g.textAlign = "center";
  g.lineJoin = "round";
  for (let i = 7; i > 0; i--) {
    g.fillStyle = i === 7 ? INK : "#6b2416";
    g.fillText(s, 1000 + i, 76 + i * 0.8, 596);
  }
  g.strokeStyle = INK;
  g.lineWidth = 5;
  g.strokeText(s, 1000, 76, 596);
  g.fillStyle = lin(0, -10, 0, 76, "#e8745a", "#b8452a");
  g.fillText(s, 1000, 76, 596);
  g.restore();
  for (const [x, y] of bulbs) {
    disc(x, y, 2.5, "#fff3cf", 0.5, "rgba(60,20,10,.7)");
  }
}
function findBulbs() {
  bulbs = [];
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 130;
  const q = c.getContext("2d", { willReadFrequently: true });
  q.font = `800 122px ${FONT}`;
  q.textAlign = "center";
  q.fillText("PERFORA", 320, 106, 596);
  const d = q.getImageData(0, 0, 640, 130).data,
    on = (x, y) => d[(y * 640 + x) * 4 + 3] > 200;
  bulbs = [];
  for (let y = 8; y < 120; y += 10)
    for (let x = 8; x < 632; x += 10)
      if (on(x, y) && on(x - 4, y) && on(x + 4, y) && on(x, y - 4) && on(x, y + 4)) bulbs.push([x + 680, y - 30]);
}

// ---------- the hall (without stage and seats, those change with the show) ----------
function hall() {
  seed(7);
  const [x, y, w, h] = ROOMS.hall;
  wallpaper(x, y, w, h, "#5d1f1b", "#7c2f26", "damask", 24);
  // painted ceiling
  sh(`M${x} ${y}H${x + w}V${y + 34}Q1000 ${y + 92} ${x} ${y + 34}Z`, lin(0, y, 0, y + 70, "#24504c", "#3c7267"), 1.2);
  clip(`M${x} ${y}H${x + w}V${y + 34}Q1000 ${y + 92} ${x} ${y + 34}Z`, () => {
    for (let i = 0; i < 46; i++) {
      const a = x + rr(0, w),
        b = y + rr(2, 56);
      disc(a, b, rr(0.8, 2), K.gold);
    }
    for (const c of [720, 860, 1140, 1280]) {
      at(c, y + 24, 1, () => {
        ink("M-34 4C-20 -14 -8 -4 0 4C8 -4 20 -14 34 4", 2.4, K.gold);
        ink("M-34 4C-20 -14 -8 -4 0 4C8 -4 20 -14 34 4", 0.8);
        disc(0, 7, 4, K.stamp, 1);
      });
    }
  });
  ink(`M${x} ${y + 34}Q1000 ${y + 92} ${x + w} ${y + 34}`, 7, K.brass2);
  ink(`M${x} ${y + 34}Q1000 ${y + 92} ${x + w} ${y + 34}`, 4, K.gold);
  for (let i = 0; i <= 52; i++) {
    const t = i / 52;
    disc(x + w * t, y + 34 + 4 * t * (1 - t) * 29, 1.6, K.brass2, 0.4);
  }
  // proscenium
  box(742, 300, 516, 296, lin(742, 0, 1258, 0, K.brass, K.gold, K.brass2, K.gold, K.brass), 1.6);
  hatch(742, 300, 516, 296, 3, 0.16);
  for (const X of [748, 1228]) {
    box(X, 318, 24, 264, lin(X, 0, X + 24, 0, "#fbe7ae", K.gold, K.brass2), 1.1);
    for (let i = 5; i < 22; i += 5) line(X + i, 336, X + i, 564, 0.9, "rgba(70,40,10,.65)");
    for (const [a, b] of [
      [318, 16],
      [564, 18],
    ]) {
      box(X - 5, a, 34, b, K.gold, 1.1);
      line(X - 5, a + b / 2, X + 29, a + b / 2, 0.8);
      for (let i = 0; i < 4; i++) ink(`M${X + i * 8} ${a + b - 2}q3 -7 6 0`, 0.9);
    }
  }
  for (let i = 0; i < 24; i++) {
    const a = 784 + i * 18.8;
    ink(`M${a} 318q4.7 -13 9.4 0q4.7 -13 9.4 0`, 1.2, "#5f431a");
    disc(a + 9.4, 310, 2, K.stamp, 0.6);
  }
  sh(
    "M940 312C950 288 976 300 984 282Q1000 268 1016 282C1024 300 1050 288 1060 312Q1000 328 940 312Z",
    lin(0, 275, 0, 320, "#ffedbb", K.brass),
    1.5,
  );
  mask(988, 300, 0.72, 1);
  mask(1013, 300, 0.72, 0);
  // three tiers of boxes each side
  for (const s of [-1, 1])
    for (let t = 0; t < 3; t++) {
      const X = (k) => 1000 + s * k,
        Y = 392 + t * 84,
        a = X(380),
        b = X(262);
      const nic = `M${a} ${Y}V${Y - 52}Q${X(321)} ${Y - 76} ${b} ${Y - 46}V${Y}Z`;
      sh(nic, lin(a, 0, b, 0, "#1c0f0d", "#4a1c17", "#2a1210"), 1.1);
      for (const k of [374, 268])
        sh(`M${X(k)} ${Y - 56}q${s * (k > 300 ? -14 : 14)} 24 ${s * (k > 300 ? -3 : 3)} 56h${s * (k > 300 ? 5 : -5)}Z`, K.stamp2, 0.8);
      sconce(X(321), Y - 46, 0.5);
      const guests = [
        [352, "gown", K.teal, "bun"],
        [330, "coat", "#26302d", 0],
        [300, "gown", K.brass2, "long"],
        [282, "coat", K.navy, 0],
      ];
      guests.forEach(([k, kd, c, d], i) => {
        if ((i + t * 2 + (s > 0)) % 5 === 4) return;
        clip(nic, () =>
          person(X(k) + rr(-3, 3), Y + 30, 60 + rr(-3, 4), {
            kind: kd,
            coat: pick([c, K.wine, "#3a4a52", K.sage2]),
            do: d || 0,
            dir: -s,
            hair: pick(["#2b1c14", "#6b4426", "#b98a4d", "#8d8d86"]),
            arm: "desk",
            specs: R() < 0.2,
            tache: !d && R() < 0.4,
            skin: pick(["#e0b08c", "#c98f68", "#f0c8a6", "#8d5a3c"]),
          }),
        );
      });
      sh(
        `M${a} ${Y - 2}Q${X(320)} ${Y + 10} ${b} ${Y - 2}V${Y + 20}Q${X(320)} ${Y + 36} ${a} ${Y + 20}Z`,
        lin(0, Y - 2, 0, Y + 32, "#f6dc9b", K.brass, K.brass2),
        1.3,
      );
      for (let i = 0; i < 7; i++) {
        const u = X(370 - i * 17),
          v = Y + 14 + Math.sin(((i + 0.5) / 7) * Math.PI) * 8;
        ink(`M${u - 6} ${v + 3}q6 -12 12 0M${u - 3} ${v + 4}q3 -5 6 0`, 1, "#5f431a");
      }
      ink(`M${a} ${Y - 1}Q${X(320)} ${Y + 11} ${b} ${Y - 1}`, 3, K.wine);
      for (let i = 0; i <= 16; i++) {
        const t0 = i / 16;
        line(X(380 - 118 * t0), Y + 20 + 4 * t0 * (1 - t0) * 15, X(380 - 118 * t0), Y + 26 + 4 * t0 * (1 - t0) * 15, 1.1, K.gold);
      }
    }
  // stage front, pit
  box(738, 586, 524, 14, lin(0, 586, 0, 600, K.wood, K.wood2), 1.2);
  for (let i = 752; i < 1256; i += 21) {
    sh(`M${i - 6} 592a6 6 0 0 1 12 0Z`, K.gold, 0.8);
    glow(i, 585, 16, K.lamp, 0.35);
  }
  rect(x, 644, w, 106, lin(0, 644, 0, 750, "#3a1512", "#1f0c0a"));
  box(720, 600, 560, 42, lin(0, 600, 0, 642, "#241612", "#120b09"), 1.1);
  for (let i = 0; i < 13; i++) {
    const a = 745 + i * 42;
    at(a, 640, 1, () =>
      person(0, 16, 46, {
        coat: "#1b2320",
        tie: K.paper,
        dir: i % 2 ? 1 : -1,
        hair: pick(["#2b1c14", "#6b4426", "#8d8d86", "#b98a4d"]),
        do: R() < 0.3 ? "bald" : 0,
        arm: "hold",
      }),
    );
    if (i % 3 === 1) {
      sh(`M${a + 12} 636q-10 -7 -5 -16q-2 -9 5 -10q7 1 5 10q5 9 -5 16Z`, "#a5622f", 0.9);
      line(a + 12, 628, a + 12, 597, 1.4);
    } else {
      sh(`M${a + 9} 622l14 -4l2 10l-14 4Z`, K.paper, 0.7);
      line(a + 17, 630, a + 17, 642, 1);
      glow(a + 16, 622, 18, K.lamp, 0.4);
    }
  }
  box(712, 634, 576, 10, lin(0, 634, 0, 644, K.gold, K.brass2), 1.1);
  shade(x, y, w, h, 0.42);
}
function seatsFor(e) {
  seed(e.id * 13 + 3);
  const pos = [];
  [16, 18, 20, 21, 23, 24, 25, 26, 27].forEach((n, q) => {
    const k = q / 8,
      W = 520 + k * 224,
      Y = 661 + q * 11.2;
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1) - 0.5) * 2,
        z = W / n;
      pos.push({ x: 1000 + u * (W / 2 - z / 2), y: Y - u * u * (5 + k * 4), z, q, u: Math.abs(u) });
    }
  });
  const free = e.left ? Math.max(1, Math.round((e.left / e.total) * 200)) : 0;
  pos
    .map((p, i) => [p.q * 0.42 + p.u * 3 + R() * 4.4, i])
    .sort((a, b) => a[0] - b[0])
    .forEach(([, i], k) => (pos[i].sold = k < 200 - free));
  clip(rp(620, 600, 760, 150), () => {
    for (const p of pos) {
      const z = p.z,
        h = z * 0.78;
      at(p.x, p.y + h * 0.62, z / 24, () => {
        if (p.sold) {
          const c = pick(["#26302d", K.forest, K.navy, "#4b2a20", K.teal, "#5a4630", K.wine, "#5f6a5a"]),
            hr = pick(["#1d1410", "#3a2417", "#6b4426", "#b98a4d", "#8d8d86", "#7a3420"]);
          sh("M-10 2Q-10 -9 0 -10Q10 -9 10 2Z", c, 0.9);
          rect(-2.4, -13, 4.8, 4, "#c99a78");
          const t = R();
          sh("M-5 -15C-6 -24 6 -24 5 -15Q4 -10 0 -10Q-4 -10 -5 -15Z", hr, 0.9);
          if (t < 0.2) disc(0, -23, 3.2, hr, 0.8);
          else if (t < 0.32) sh("M-6 -14Q-8 -6 0 -5Q8 -6 6 -14Z", hr, 0.8);
          else if (t < 0.4) {
            sh("M-5.4 -19L-4.6 -30H4.6L5.4 -19Z", "#151b19", 0.9);
            oval(0, -19, 8, 1.8, "#151b19", 0.8);
            line(-5, -21.4, 5, -21.4, 1.6, K.stamp2);
          } else if (t < 0.48) sh("M-6 -14C-7 -26 7 -26 6 -14Q0 -17 -6 -14Z", pick([K.stamp, K.brass, K.sage]), 0.9);
          else if (t < 0.54) oval(0, -18, 2.6, 2.6, "#d9a580");
        }
        // seat back in front of the person
        const top = p.sold ? -5 : -11;
        sh(
          `M-11 9V${top + 4}Q-11 ${top} -6 ${top}Q0 ${top - 3} 6 ${top}Q11 ${top} 11 ${top + 4}V9Z`,
          p.sold ? lin(0, top, 0, 9, "#7a2a20", "#3f130e") : lin(0, top, 0, 9, "#e8694c", "#a63a24"),
          1,
        );
        ink(
          `M-8.4 8V${top + 5}Q-8 ${top + 2.4} 0 ${top + 1}Q8 ${top + 2.4} 8.4 ${top + 5}V8`,
          0.8,
          p.sold ? "rgba(240,205,126,.35)" : K.gold,
        );
        if (!p.sold) {
          disc(0, -3, 1.1, K.gold);
          disc(-4.4, 0, 0.9, K.gold);
          disc(4.4, 0, 0.9, K.gold);
        }
      });
    }
    rect(620, 644, 760, 106, lin(0, 644, 0, 750, "rgba(10,6,5,.12)", "rgba(10,6,5,.02)", "rgba(10,6,5,.3)"));
  });
}

// ---------- venues: the map room ----------
const CZ = [
    12.09, 50.25, 12.5, 50.4, 13, 50.45, 13.5, 50.65, 14.3, 50.88, 14.4, 51.02, 14.9, 51, 15, 50.85, 15.4, 50.78, 15.8, 50.75, 16.2, 50.63,
    16.45, 50.58, 16.2, 50.42, 16.6, 50.15, 16.95, 50.22, 17, 50.42, 17.6, 50.27, 17.75, 50.1, 18, 50.02, 18.55, 49.92, 18.85, 49.52, 18.4,
    49.4, 18.1, 49.08, 17.6, 48.83, 17.2, 48.87, 16.95, 48.62, 16.1, 48.75, 15, 49, 14.7, 48.6, 14, 48.6, 13.5, 48.95, 12.65, 49.42, 12.4,
    49.77,
  ],
  SK = [
    18.85, 49.52, 19.15, 49.4, 19.45, 49.6, 19.8, 49.2, 20.1, 49.2, 20.35, 49.4, 20.9, 49.3, 21.6, 49.43, 22.55, 49.08, 22.15, 48.4, 21.5,
    48.5, 20.5, 48.5, 20.3, 48.26, 19.6, 48.2, 18.8, 48.05, 18.75, 47.8, 17.9, 47.75, 17.15, 48, 16.95, 48.25, 16.85, 48.4, 16.95, 48.62,
    17.2, 48.87, 17.6, 48.83, 18.1, 49.08, 18.4, 49.4,
  ];
const CITY = [
  ["Praha", 14.44, 50.08, -1],
  ["Brno", 16.61, 49.2, -1],
  ["Ostrava", 18.28, 49.83, 1],
  ["Trenčín", 18.04, 48.89, 1],
  ["Bratislava", 17.11, 48.15, 1],
  ["Košice", 21.26, 48.72, -1],
];
function venues() {
  seed(12);
  const [x, y, w, h] = ROOMS.venues;
  wallpaper(x, y, w, h, "#1f4a45", "#2d625a", "damask", 22);
  cornice(x, y, w, 13);
  wainscot(x, y + 252, w, 98, K.wood);
  planks(x, y + h - 14, w, 14, K.wood, 2);
  // the map
  const mx = x + 28,
    my = y + 42,
    mw = 282,
    mh = 158;
  picture(mx - 8, my - 8, mw + 16, mh + 16, () => {});
  rect(mx, my, mw, mh, lin(mx, my, mx + mw, my + mh, "#ead9ac", "#d3bb84"));
  clip(rp(mx, my, mw, mh), () => {
    const s = (mw - 22) / 10.6,
      X = (a) => mx + 11 + (a - 12.05) * s,
      Y = (b) => my + 14 + (51.05 - b) * s * 1.53;
    for (let i = 0; i < 12; i++) {
      line(mx + i * 26, my, mx + i * 26, my + mh, 0.4, "rgba(80,50,20,.4)");
      line(mx, my + i * 20, mx + mw, my + i * 20, 0.4, "rgba(80,50,20,.4)");
    }
    for (const [c, f] of [
      [CZ, "#a9bfa4"],
      [SK, "#e0a074"],
    ]) {
      const p = new Path2D();
      for (let i = 0; i < c.length; i += 2) p[i ? "lineTo" : "moveTo"](X(c[i]), Y(c[i + 1]));
      p.closePath();
      g.save();
      g.translate(1.5, 2);
      fill(p, "rgba(60,35,15,.35)");
      g.restore();
      sh(p, f, 1.3);
      clip(p, () => hatch(mx, my, mw, mh, 5, 0.12));
    }
    for (let i = 0; i < 11; i++) {
      const a = X(rr(19.7, 20.7)),
        b = Y(rr(49, 49.18));
      ink(`M${a - 4} ${b}l4 -6l4 6M${a} ${b - 6}l1 5`, 0.8);
    }
    ink(`M${X(16.9)} ${Y(48.2)}Q${X(17.6)} ${Y(47.85)} ${X(18.8)} ${Y(47.8)}`, 2, "#3f7285");
    ink(`M${X(14.4)} ${Y(48.7)}Q${X(14.1)} ${Y(49.4)} ${X(14.44)} ${Y(50.08)}T${X(14.2)} ${Y(50.85)}`, 1.6, "#3f7285");
    const o = CITY.map((c) => [X(c[1]), Y(c[2])]);
    for (let i = 1; i < o.length; i++)
      ink(`M${o[i - 1]}Q${(o[i - 1][0] + o[i][0]) / 2} ${(o[i - 1][1] + o[i][1]) / 2 + 7} ${o[i]}`, 1.1, K.stamp2);
    CITY.forEach(([n, , , d], i) => {
      const [a, b] = o[i];
      line(a, b, a + 1, b - 9, 1.2);
      disc(a + 1, b - 11, 3.4, K.stamp, 0.9);
      disc(a, b - 12, 1, "#ffd5c4");
      text(n, a + (d > 0 ? 7 : i === 5 ? 14 : -5), b + (i === 5 ? 23 : 1), 8.6, INK, { al: d > 0 ? "left" : "right" });
    });
    text("N", mx + mw - 16, my + 24, 9, K.wood2);
    sh(`M${mx + mw - 16} ${my + 28}l4 12l-4 -3l-4 3Z`, K.stamp, 0.7);
    rect(mx, my, mw, mh, rad(mx + mw / 2, my + mh / 2, mw * 0.62, [0, "rgba(255,240,200,.18)"], [1, "rgba(70,40,15,.32)"]));
  });
  for (const a of [x + 100, x + 238]) {
    ink(`M${a} ${my - 16}q0 -12 10 -12`, 2, K.brass2);
    sh(`M${a + 4} ${my - 32}h16l5 9h-26Z`, K.gold, 0.9);
  }
  glow(x + w / 2, my + 26, 170, K.lamp, 0.34);
  // desk with globe, papers, lamp
  const d = y + h - 14;
  sh(`M${x + 96} ${d - 60}H${x + 252}V${d - 52}H${x + 96}Z`, lin(0, d - 60, 0, d - 52, lt(K.wood, 0.15), K.wood), 1.1);
  box(x + 102, d - 52, 46, 52, K.wood2, 1);
  box(x + 200, d - 52, 46, 52, K.wood2, 1);
  for (const a of [x + 106, x + 204])
    for (let i = 0; i < 3; i++) {
      box(a, d - 49 + i * 16, 38, 14, K.wood, 0.8);
      disc(a + 19, d - 42 + i * 16, 1.7, K.gold, 0.5);
    }
  sh(`M${x + 140} ${d - 62}l50 -3l6 5h-52Z`, K.paper, 0.8);
  ink(`M${x + 148} ${d - 62}h30M${x + 152} ${d - 64}h26`, 0.6);
  for (let i = 0; i < 4; i++) {
    box(x + 206 + i * 8, d - 68, 7, 8, pick([K.wine, K.forest, K.brass]), 0.7);
  }
  line(x + 122, d - 60, x + 122, d - 84, 2.4, K.brass2);
  sh(`M${x + 108} ${d - 82}Q${x + 122} ${d - 100} ${x + 138} ${d - 82}Z`, "#2f7a55", 1.1);
  glow(x + 122, d - 74, 64, K.lamp, 0.65);
  // big globe
  const G = x + 52;
  ink(`M${G - 14} ${d}L${G} ${d - 24}L${G + 14} ${d}M${G} ${d}V${d - 28}`, 3, K.wood);
  disc(G, d - 56, 29, rad(G - 10, d - 68, 52, "#9fc7bd", "#4a8580", "#173a3a"), 1.4);
  clip(
    (() => {
      const p = new Path2D();
      p.arc(G, d - 56, 28, 0, TAU);
      return p;
    })(),
    () => {
      sh(`M${G - 20} ${d - 76}q14 -10 22 0q10 4 4 12q-12 4 -8 14q-10 10 -16 -4q-10 -8 -2 -22Z`, "#d6b877", 0.8);
      sh(`M${G + 10} ${d - 62}q14 -4 20 6q-4 18 -14 20q-8 -14 -6 -26Z`, "#d6b877", 0.8);
      for (let i = -2; i < 3; i++) ink(`M${G - 30} ${d - 56 + i * 11}q30 7 60 0`, 0.5, "rgba(10,20,18,.5)");
    },
  );
  ink(`M${G - 22} ${d - 82}A34 34 0 1 0 ${G + 24} ${d - 32}`, 2.6, K.gold);
  ink(`M${G - 22} ${d - 82}A34 34 0 1 0 ${G + 24} ${d - 32}`, 0.7);
  // map tubes, ladder, shelf
  box(x + w - 42, d - 44, 30, 44, lin(x + w - 42, 0, x + w - 12, 0, K.brass, K.brass2), 1.1);
  [
    [0, -34],
    [7, -46],
    [14, -30],
    [21, -42],
  ].forEach(([a, b], i) => {
    box(x + w - 39 + a, d - 44 + b, 6, -b + 4, i % 2 ? K.paper : "#dcc48f", 0.8);
    disc(x + w - 36 + a, d - 44 + b, 3, "#c7ab70", 0.7);
  });
  person(x + 84, d + 4, 86, { kind: "gown", coat: K.brass2, do: "bun", hair: "#6b4426", arm: "point", specs: 1, dir: 1, stole: "#dfe5d2" });
  person(x + 266, d + 4, 92, { coat: K.wine, dir: -1, arm: "hold", item: "paper", hair: "#8d8d86", beard: 1, specs: 1 });
  shade(x, y, w, h, 0.45);
}

// ---------- my tickets: the cloakroom ----------
function coat(x, y, c, L, kind) {
  at(x, y, 1, () => {
    ink("M0 -8q5 -1 4 -5q-2 -3 -5 0M0 -8L-13 0M0 -8L13 0", 1.6, "#d8b777");
    sh(
      `M-13 0Q0 -8 13 0Q17 ${L * 0.4} 15 ${L}Q0 ${L + 4} -15 ${L}Q-17 ${L * 0.4} -13 0Z`,
      lin(-15, 0, 15, 0, dk(c, 0.35), c, dk(c, 0.12)),
      1.2,
    );
    sh(`M-13 0Q-20 ${L * 0.3} -17 ${L * 0.72}L-12 ${L * 0.72}L-10 10Z`, dk(c, 0.2), 1);
    sh(`M13 0Q20 ${L * 0.3} 17 ${L * 0.72}L12 ${L * 0.72}L10 10Z`, dk(c, 0.1), 1);
    ink(`M-6 -3L0 14L6 -3M0 14V${L}`, 1, dk(c, 0.6));
    for (let i = 20; i < L - 6; i += 11) disc(3, i, 1.3, K.gold, 0.4);
    if (kind === 1) sh("M-9 -3Q0 8 9 -3Q12 6 7 12Q0 4 -7 12Q-12 6 -9 -3Z", "#d9c8a0", 1);
    if (kind === 2) sh(`M-4 -4Q0 2 5 -4L6 ${L * 0.6}h-6L-1 6Z`, K.stamp, 1);
    for (const k of [-9, 8]) ink(`M${k} ${L * 0.4}Q${k * 1.1} ${L * 0.7} ${k * 0.9} ${L - 1}`, 0.7, dk(c, 0.5));
  });
}
function mine() {
  seed(23);
  const [x, y, w, h] = ROOMS.mine;
  wallpaper(x, y, w, h, "#8f5c2e", "#a9743c", "stripe", 26);
  cornice(x, y, w, 13);
  const d = y + h - 14;
  planks(x, d, w, 14, K.wood, 2);
  // hat shelf, with suitcases
  box(x + 126, y + 62, 204, 7, K.wood, 1.1);
  [
    [0, 40, 25, K.wine],
    [44, 34, 20, K.brass2],
    [50, 26, 14, K.forest, -20],
  ].forEach(([a, b, c, f, u = 0]) => {
    sh(rnd(x + 132 + a, y + 62 - c + u, b, c, 3), f, 1.1);
    line(x + 132 + a + b * 0.25, y + 62 - c + u, x + 132 + a + b * 0.25, y + 62 + u, 1.4, K.gold);
    line(x + 132 + a + b * 0.75, y + 62 - c + u, x + 132 + a + b * 0.75, y + 62 + u, 1.4, K.gold);
    ink(`M${x + 132 + a + b * 0.4} ${y + 62 - c + u}v-4h${b * 0.2}v4`, 1.3);
  });
  for (const [a, k] of [
    [238, "top"],
    [268, "fedora"],
    [300, "bowler"],
  ])
    at(x + a, y + 69, 1.35, () => {
      const H = k === "fedora" ? "#6b4a2f" : "#1a1f1d";
      if (k === "top") {
        sh("M-6 -6L-7 -20Q0 -22 7 -20L6 -6Z", H, 0.9);
        rect(-6, -10, 12, 3, K.stamp);
      } else if (k === "bowler") sh("M-7 -6C-8 -16 8 -16 7 -6Z", H, 0.9);
      else sh("M-7 -6L-5 -15Q0 -12 5 -15L7 -6Z", H, 0.9);
      oval(0, -6, 11, 2, H, 0.9);
    });
  // the rail
  line(x + 120, y + 86, x + 334, y + 86, 5);
  line(x + 120, y + 86, x + 334, y + 86, 3, K.gold);
  ["#2c4a3b", K.stamp2, "#6b4a2f", K.navy, "#5d1f1b", "#7f8b6b", "#26302d", "#8a6429", "#24504c"].forEach((c, i) =>
    coat(x + 140 + i * 21.4, y + 100, c, 74 + ((i * 29) % 27), [0, 1, 0, 2, 0, 0, 1, 0, 2][i]),
  );
  // brass-numbered ticket board: YOUR hooks (tickets are hung here live)
  box(x + 12, y + 38, 96, 152, lin(x + 12, 0, x + 108, 0, lt(K.wood, 0.1), K.wood2), 1.4);
  box(x + 17, y + 43, 86, 142, "#234236", 1);
  text(words.yourTickets, x + 60, y + 56, 8.6, K.gold, { max: 78 });
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 2; i++) {
      const a = x + 38 + i * 44,
        b = y + 66 + j * 40;
      disc(a, b, 2.6, K.gold, 0.8);
      ink(`M${a} ${b}q0 7 5 4`, 1.5, K.gold);
    }
  sconce(x + 116, y + 36, 0.8);
  sconce(x + w - 16, y + 36, 0.8);
  // counter, attendant, bell, cat, umbrellas
  person(x + 190, d - 8, 98, {
    coat: K.wine,
    hat: "pill",
    hatc: K.wine,
    arm: "hold",
    item: "ticket",
    dir: -1,
    hair: "#6b4426",
    tie: K.gold,
  });
  const c = d - 56;
  box(x + 112, c, 214, 9, lin(0, c, 0, c + 9, lt(K.wood, 0.25), K.wood), 1.2);
  wainscot(x + 118, c + 9, 202, 47, "#6b3a22", 40);
  sh(`M${x + 240} ${c}a9 8 0 0 1 18 0Z`, K.gold, 1);
  disc(x + 249, c - 9, 1.8, K.gold, 0.7);
  sh(
    `M${x + 276} ${c}Q${x + 274} ${c - 17} ${x + 292} ${c - 16}Q${x + 298} ${c - 23} ${x + 304} ${c - 23}l1 -6l5 4l5 -4l1 8Q${x + 319} ${c - 12} ${x + 313} ${c - 9}L${x + 314} ${c}Z`,
    "#d98b4a",
    1.2,
  );
  ink(`M${x + 278} ${c - 2}q-16 3 -14 -8q3 -6 8 -2`, 3.4, "#d98b4a");
  for (let i = 0; i < 4; i++) line(x + 282 + i * 6, c - 15, x + 281 + i * 6, c - 8, 1.2, "#8d4a20");
  line(x + 306, c - 17, x + 309, c - 17, 1);
  line(x + 311, c - 17, x + 314, c - 17, 1);
  sh(`M${x + 30} ${d}L${x + 26} ${d - 42}H${x + 60}L${x + 56} ${d}Z`, lin(x + 26, 0, x + 60, 0, "#4a8580", "#1c3f3c"), 1.2);
  for (const [a, f, r] of [
    [34, K.stamp, -7],
    [43, "#1a1f1d", 1],
    [52, K.brass, 9],
  ]) {
    sh(`M${x + a - 3} ${d - 40}L${x + a + r - 1} ${d - 70}h2.5L${x + a + 4} ${d - 40}Z`, f, 1);
    line(x + a + r, d - 70, x + a + r * 1.2, d - 80, 1.8);
    ink(`M${x + a + r * 1.2} ${d - 80}q1 -8 7 -7q4 2 2 6`, 4);
    ink(`M${x + a + r * 1.2} ${d - 80}q1 -8 7 -7q4 2 2 6`, 2.2, K.gold);
  }
  person(x + 88, d + 5, 92, {
    kind: "long",
    coat: "#3d5a4c",
    hat: "fedora",
    hatc: "#2a3f36",
    dir: 1,
    arm: "hold",
    item: "ticket",
    scarf: K.stamp,
  });
  glow(x + w / 2, y + 60, 180, K.lamp, 0.26);
  shade(x, y, w, h, 0.42);
}

// ---------- all events: box office with real posters ----------
function poster(i, x, y, w, h) {
  const e = shows[i];
  if (!e) return;
  rect(x + 1.5, y + 2, w, h, "rgba(0,0,0,.35)");
  box(x, y, w, h, K.paper, 0.9);
  const ph = h * 0.68,
    s = (ph - 2) / 250;
  clip(rp(x + 2, y + 2, w - 4, ph - 2), () => {
    g.save();
    g.translate(x + w / 2 - 220 * s, y + 2);
    g.scale(s, s);
    const o = R;
    SETS[e.id]();
    setRandom(o);
    g.restore();
  });
  line(x + 2, y + ph, x + w - 2, y + ph, 0.8);
  const z = w / 9.4;
  const q = e.name.split(/[ :]+/);
  // Two words, or three when the second one is as short as "of"
  text(q.slice(0, q[1]?.length < 3 ? 3 : 2).join(" "), x + w / 2, y + ph + z * 1.35, z, INK, { max: w - 5 });
  text(e.date, x + w / 2, y + ph + z * 2.7, z * 0.95, K.stamp2, { max: w - 5 });
  disc(x + w / 2, y + 1.5, 1.2, K.stamp, 0.4);
}
function events() {
  seed(41);
  const [x, y, w, h] = ROOMS.events;
  wallpaper(x, y, w, h, "#c9b182", "#b89d6b", "diamond", 20);
  cornice(x, y, w, 12);
  const d = y + h - 16;
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < w / 16; i++) sh(`M${x + i * 16} ${d + j * 8}h16v8h-16Z`, (i + j) % 2 ? "#e8dcc0" : "#7d2a1e", 0.5);
  wainscot(x, d - 58, w, 58, "#2f5a48", 36);
  // posters: small versions of the real stage sets
  for (let i = 0; i < 12; i++) poster(i, x + 15 + (i % 6) * 41, y + 38 + ((i / 6) | 0) * 72, 37, 66);
  for (const a of [80, 200]) sconceDown(x + a, y + 28);
  // booth
  const b = x + 276;
  box(b, y + 24, 150, h - 40, lin(b, 0, b + 150, 0, "#7a3a22", "#5a2616", "#3d180e"), 1.5);
  sh(`M${b - 6} ${y + 34}Q${b + 75} ${y - 6} ${b + 156} ${y + 34}Z`, lin(0, y + 10, 0, y + 34, K.gold, K.brass2), 1.4);
  text(words.tickets, b + 75, y + 30, 13, K.wine, { max: 120 });
  for (let i = 0; i < 15; i++) {
    const t = i / 14;
    const u = b + 152 * t - 1,
      v = y + 36 - 4 * t * (1 - t) * 18;
    disc(u, v - 2, 2.2, "#fff3cf", 0.6);
    glow(u, v, 9, K.lamp, 0.5);
  }
  const W = `M${b + 20} ${d - 64}V${y + 72}Q${b + 75} ${y + 34} ${b + 130} ${y + 72}V${d - 64}Z`;
  sh(W, lin(0, y + 50, 0, d - 64, "#ffe4a4", "#d99a4e"), 1.4);
  clip(W, () => {
    for (let j = 0; j < 3; j++) {
      box(b + 18, y + 88 + j * 19, 114, 3, K.wood2, 0.6);
      for (let i = 0; i < 17; i++)
        if (R() < 0.8) box(b + 22 + i * 6.5, y + 77 + j * 19, 4.6, 11, pick([K.stamp, K.paper, K.sage, K.gold]), 0.5);
    }
    person(b + 56, d + 4, 104, { coat: "#26302d", tie: K.stamp, hat: "pill", hatc: "#7a2a20", arm: "desk", tache: 1, dir: -1 });
    person(b + 100, d + 4, 98, { kind: "gown", coat: K.teal, do: "bun", hair: "#7a3420", arm: "desk", specs: 1, stole: K.paper });
  });
  for (let i = 1; i < 7; i++) line(b + 20 + i * 15.7, y + 58, b + 20 + i * 15.7, y + 84, 1.4, K.gold);
  line(b + 20, y + 84, b + 130, y + 84, 2, K.gold);
  ink(W, 2, K.brass2);
  box(b - 4, d - 64, 158, 9, lin(0, d - 64, 0, d - 55, lt(K.wood, 0.25), K.wood2), 1.2);
  wainscot(b + 4, d - 55, 142, 55, "#6b2e1b", 46);
  glow(b + 75, y + 90, 110, K.lamp, 0.5);
  // queue behind a rope
  [
    [250, { kind: "long", coat: "#6b4a2f", hat: "bowler", arm: "hold", item: "ticket" }, 94],
    [208, { kind: "gown", coat: K.stamp2, hat: "cloche", hatc: "#5a2a1c", item: "bag", arm: "hip" }, 88],
    [168, { coat: K.navy, beard: 1, hair: "#8d8d86", item: "cane", arm: "down" }, 95],
    [136, { kind: "gown", coat: "#3f7a62", do: "long", hair: "#b98a4d", arm: "wave", dir: -1 }, 66],
    [104, { kind: "long", coat: "#26302d", hat: "fedora", scarf: K.stamp, arm: "hold", item: "paper" }, 96],
    [52, { kind: "gown", coat: K.brass2, do: "bun", stole: "#efe3c8", arm: "point" }, 90],
  ].forEach(([a, o, s]) => person(x + a, d + 10, s, o));
  for (const a of [30, 120, 226]) {
    line(x + a, d + 13, x + a, d - 26, 3.4, K.brass2);
    line(x + a, d + 13, x + a, d - 26, 1.6, K.gold);
    disc(x + a, d - 28, 3.4, K.gold, 0.9);
    oval(x + a, d + 13, 8, 2.4, K.brass2, 0.9);
  }
  ink(`M${x + 30} ${d - 24}Q${x + 75} ${d + 2} ${x + 120} ${d - 24}Q${x + 173} ${d + 4} ${x + 226} ${d - 24}`, 4.4);
  ink(`M${x + 30} ${d - 24}Q${x + 75} ${d + 2} ${x + 120} ${d - 24}Q${x + 173} ${d + 4} ${x + 226} ${d - 24}`, 3, K.stamp);
  shade(x, y, w, h, 0.36);
}
function sconceDown(x, y) {
  ink(`M${x - 14} ${y - 4}q0 -9 14 -9q14 0 14 9`, 2, K.brass2);
  for (const k of [-14, 14]) sh(`M${x + k - 6} ${y + 5}l3 -9h6l3 9Z`, K.gold, 0.8);
  glow(x, y + 14, 74, K.lamp, 0.5);
}

// ---------- foyer: the way in ----------
function foyer() {
  seed(55);
  const [x, y, w, h] = ROOMS.foyer;
  wallpaper(x, y, w, h, "#7b2a21", "#91392b", "damask", 24);
  cornice(x, y, w, 14);
  const d = y + h - 14;
  for (let i = 0; i < w / 20; i++) sh(`M${x + i * 20} ${d}l20 0l-6 14h-20Z`, i % 2 ? "#e8dcc0" : "#33433d", 0.6);
  // mirrors, columns
  for (const s of [-1, 1]) {
    const X = 1000 + s * 208;
    picture(X - 28, y + 40, 56, 96, (a, b, p, q) => {
      rect(a, b, p, q, lin(a, b, a + p, b + q, "#bcd3c6", "#e9e3c4", "#7da08f"));
      for (let i = 0; i < 5; i++) line(a + i * 14 - 10, b + q, a + i * 14 + 24, b, 2, "rgba(255,255,255,.22)");
      glow(a + p / 2, b + 16, 30, K.lamp, 0.7);
    });
    plant(1000 + s * 254, d + 6, 96, s + 9);
  }
  for (const X of [842, 1158]) {
    box(X - 13, y + 26, 26, h - 40, lin(X - 13, 0, X + 13, 0, "#f3e6c6", "#cdb78a", "#7e6a48"), 1.2);
    for (let i = 0; i < 14; i++)
      ink(`M${X - 12 + rr(0, 10)} ${y + 40 + i * 15}q${rr(2, 8)} ${rr(4, 12)} ${rr(6, 14)} ${rr(6, 14)}`, 0.7, "rgba(120,80,45,.5)");
    for (const [a, b] of [
      [y + 16, 16],
      [d - 12, 12],
    ]) {
      box(X - 19, a, 38, b, K.gold, 1.1);
      line(X - 19, a + b / 2, X + 19, a + b / 2, 0.8);
    }
    ink(`M${X - 17} ${y + 30}q-3 -9 5 -9M${X + 17} ${y + 30}q3 -9 -5 -9`, 2, K.brass2);
  }
  // grand stair
  const n = 14;
  for (let i = n; i >= 0; i--) {
    const t = i / n,
      W = 150 - t * 62,
      Y = d - t * 146;
    rect(1000 - W, Y - 11, W * 2, 11.6, mix("#e9dcbc", "#a8946c", t * 0.5));
    line(1000 - W, Y - 11, 1000 + W, Y - 11, 0.9);
    line(1000 - W, Y, 1000 + W, Y, 0.6, "rgba(0,0,0,.5)");
    const c = 54 - t * 20;
    rect(1000 - c, Y - 11, c * 2, 11.6, lin(0, Y - 11, 0, Y, "#d2563a", "#7e2719"));
    line(1000 - c, Y - 11, 1000 - c, Y, 1.4, K.gold);
    line(1000 + c, Y - 11, 1000 + c, Y, 1.4, K.gold);
    line(1000 - c, Y - 1, 1000 + c, Y - 1, 1.1, K.gold);
  }
  sh(`M914 ${d - 157}V${y + 58}Q1000 ${y + 6} 1086 ${y + 58}V${d - 157}Z`, lin(0, y + 30, 0, d - 157, "#ffe0a0", "#f0b262"), 1.6);
  clip(`M914 ${d - 157}V${y + 58}Q1000 ${y + 6} 1086 ${y + 58}V${d - 157}Z`, () => {
    sh(`M914 ${y + 20}q34 34 6 90h-10ZM1086 ${y + 20}q-34 34 -6 90h10Z`, K.stamp2, 1);
    glow(1000, y + 70, 80, "#fff1cf", 0.7);
    person(976, d - 155, 46, { coat: "#26302d", dir: 1 });
    person(1016, d - 155, 44, { kind: "gown", coat: K.wine, do: "bun", dir: -1 });
  });
  for (const s of [-1, 1]) {
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        X = 1000 + s * (152 - t * 62),
        Y = d - t * 146;
      sh(`M${X - 2.4} ${Y - 11}q-3 -9 0 -13q1 -6 2.4 -7q1.4 1 2.4 7q3 4 0 13Z`, K.paper, 0.8);
    }
    line(1000 + s * 154, d - 32, 1000 + s * 91, d - 178, 7);
    line(1000 + s * 154, d - 32, 1000 + s * 91, d - 178, 4.6, lt(K.wood, 0.15));
    box(1000 + s * 160 - 8, d - 46, 16, 46, lin(1000 + s * 160 - 8, 0, 1000 + s * 160 + 8, 0, "#f3e6c6", "#a8946c"), 1.2);
    const X = 1000 + s * 160;
    line(X, d - 46, X, d - 84, 3, K.brass2);
    for (const k of [-9, 0, 9]) {
      disc(X + k, d - 88 - (k ? 0 : 7), 6, "#fff3cf", 1);
    }
    glow(X, d - 88, 74, K.lamp, 0.6);
  }
  chandelier(1000, y + 34, 0.8);
  // guests
  [
    [752, 96, { coat: "#1a211f", tie: K.paper, arm: "hip", tache: 1 }],
    [784, 90, { kind: "gown", coat: K.sage2, do: "bun", stole: K.paper, arm: "hold", item: "bag", dir: -1 }],
    [868, 92, { kind: "long", coat: K.navy, hat: "top", item: "cane", arm: "down" }],
    [930, 86, { kind: "gown", coat: "#d9a441", do: "long", hair: "#3a2417", arm: "wave" }],
    [1068, 95, { coat: K.wine, hat: "pill", hatc: K.wine, tie: K.gold, arm: "point", dir: -1 }],
    [1130, 88, { kind: "gown", coat: K.teal, hat: "cloche", hatc: K.gold, arm: "hold", item: "ticket", dir: -1 }],
    [1206, 95, { coat: "#5a4630", beard: 1, hair: "#8d8d86", specs: 1, arm: "hold", item: "paper", dir: -1 }],
    [1236, 64, { coat: K.stamp2, hat: "cap", arm: "wave", dir: -1 }],
  ].forEach(([a, s, o]) => person(a, d + 9, s, o));
  shade(x, y, w, h, 0.36);
}

// ---------- help: the information desk ----------
function help() {
  seed(63);
  const [x, y, w, h] = ROOMS.help;
  wallpaper(x, y, w, h, "#3f6354", "#4d7564", "stripe", 26);
  cornice(x, y, w, 12);
  const d = y + h - 14;
  planks(x, d, w, 14, "#8a5a33", 2);
  wainscot(x, d - 62, w, 62, "#5a3a22", 36);
  // letter racks
  const a = x + 204,
    b = y + 34;
  box(a, b, 222, 122, K.wood2, 1.4);
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 9; i++) {
      const X = a + 5 + i * 23.7,
        Y = b + 5 + j * 22.8;
      box(X, Y, 21.7, 20.8, "#1e120a", 0.8);
      const n = (R() * 4) | 0;
      for (let k = 0; k < n; k++) {
        sh(`M${X + 2 + k * 2} ${Y + 20 - k * 3}l2 -${9 + k}h13l1 ${9 + k}Z`, pick([K.paper, "#ecdcb6", "#e6c8b0", "#cfdccb"]), 0.7);
        if (k === n - 1) {
          ink(`M${X + 4 + k * 2} ${Y + 11 - k * 4}l6 5l6 -5`, 0.7);
          disc(X + 10 + k * 2, Y + 16 - k * 4, 1.5, K.stamp);
        }
      }
      rect(X + 7, Y + 18.2, 8, 2.6, K.gold);
    }
  // big sign and clock
  line(x + 68, y + 12, x + 68, y + 38, 2.4, K.brass2);
  disc(x + 68, y + 68, 32, lin(x + 36, y + 36, x + 100, y + 100, "#fff6da", "#f2cf86"), 2);
  disc(x + 68, y + 68, 27.5, 0, 1.2, K.stamp2);
  text("?", x + 68, y + 85, 46, K.stamp2, { w: 800 });
  glow(x + 68, y + 68, 96, K.lamp, 0.55);
  box(x + 130, y + 36, 46, 112, lin(x + 130, 0, x + 176, 0, lt(K.wood, 0.12), K.wood2), 1.3);
  disc(x + 153, y + 58, 16, "#fff3d2", 1.2);
  line(x + 153, y + 58, x + 153, y + 47, 1.6);
  line(x + 153, y + 58, x + 161, y + 62, 1.6);
  box(x + 140, y + 82, 26, 58, "#1e120a", 1);
  line(x + 153, y + 82, x + 156, y + 120, 1.4, K.gold);
  disc(x + 156, y + 124, 7, K.gold, 1);
  // staff
  person(x + 252, d - 6, 100, { coat: K.wine, tie: K.gold, hat: "pill", hatc: K.wine, arm: "point", dir: -1, hair: "#2b1c14" });
  person(x + 342, d - 6, 97, { kind: "gown", coat: "#2f5a48", do: "bun", hair: "#7a3420", specs: 1, arm: "desk", stole: K.paper });
  // desk
  const c = d - 60;
  sh(`M${x + 186} ${c}H${x + 430}V${c + 10}H${x + 186}Z`, lin(0, c, 0, c + 10, lt(K.wood, 0.3), K.wood), 1.3);
  wainscot(x + 194, c + 10, 228, 50, "#7a4526", 38);
  for (const k of [222, 308, 394]) mask(x + k, c + 36, 0.62, k !== 308);
  sh(`M${x + 206} ${c}a9 8 0 0 1 18 0Z`, K.gold, 1);
  disc(x + 215, c - 9, 1.8, K.gold, 0.7);
  sh(`M${x + 286} ${c}l5 -11h20l5 11Z`, "#151b19", 1.1);
  disc(x + 301, c - 5, 4, K.gold, 0.7);
  ink(`M${x + 286} ${c - 13}q15 -7 30 0`, 4.4, "#151b19");
  sh(`M${x + 392} ${c}v-16h4v16Z`, K.brass, 0.8);
  sh(`M${x + 378} ${c - 15}q16 -20 32 0Z`, "#2f7a55", 1.1);
  glow(x + 394, c - 8, 56, K.lamp, 0.6);
  for (let i = 0; i < 4; i++) box(x + 342 + i * 1.5, c - 3 - i * 2.4, 26, 2.4, pick([K.paper, "#ecdcb6"]), 0.6);
  // visitors, leaflet stand, luggage
  person(x + 158, d + 8, 94, { kind: "long", coat: "#7a5a34", hat: "fedora", hatc: "#4a3420", arm: "hold", item: "paper", dir: 1 });
  person(x + 112, d + 8, 86, { kind: "gown", coat: K.stamp2, do: "long", hair: "#3a2417", arm: "hip", dir: 1 });
  person(x + 92, d + 8, 56, { coat: K.navy, hat: "cap", arm: "point", dir: 1 });
  plant(x + 30, d + 6, 104, 14);
  sh(rnd(x + 186, d - 14, 34, 22, 3), K.brass2, 1.2);
  line(x + 194, d - 14, x + 194, d + 8, 1.6, K.gold);
  line(x + 212, d - 14, x + 212, d + 8, 1.6, K.gold);
  ink(`M${x + 197} ${d - 14}v-5h12v5`, 1.6);
  shade(x, y, w, h, 0.38);
}

// ---------- how it's built: the machine room under the hall ----------
const M = [
  [668, "GATEWAY"],
  [812, "BOOKING"],
  [1120, "ORDERS"],
  [1272, "INVENTORY"],
];
function plate(x, y, s, w = 74) {
  box(x - w / 2, y, w, 15, lin(0, y, 0, y + 15, "#f8e3a6", K.brass), 1.1);
  text(s, x, y + 11, 8.6, K.wood2, { max: w - 8 });
  disc(x - w / 2 + 3, y + 7.5, 1, K.wood2);
  disc(x + w / 2 - 3, y + 7.5, 1, K.wood2);
}
function gauge(x, y, r, t) {
  disc(x, y, r + 2, K.brass, 1);
  disc(x, y, r, "#fff3d2", 0.8);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.85 + i * 0.217);
    line(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92, 0.7);
  }
  const a = Math.PI * (0.85 + t * 1.3);
  line(x, y, x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, 1.1, K.stamp2);
  disc(x, y, 1.2, INK);
}
function built() {
  seed(88);
  const [x, y, w, h] = ROOMS.built;
  masonry(x, y, w, h, "#7a4c38", 22, 10);
  for (let i = 0; i < 4; i++) {
    const a = x + i * 190;
    const p = `M${a + 8} ${y + h}V${y + 70}Q${a + 95} ${y - 26} ${a + 182} ${y + 70}V${y + h}Z`;
    fill(p, lin(0, y, 0, y + h, "#241813", "#3d2a20"));
    clip(p, () => {
      g.globalAlpha = 0.4;
      masonry(a, y, 190, h, "#5a4034", 20, 9);
      g.globalAlpha = 1;
    });
    ink(p, 1.4);
    for (let k = 0; k <= 14; k++) {
      const t = k / 14,
        u = 1 - t,
        X = u * u * (a + 8) + 2 * u * t * (a + 95) + t * t * (a + 182),
        Y = u * u * (y + 70) + 2 * u * t * (y - 26) + t * t * (y + 70);
      const n = Math.atan2(Y - (y + 120), X - (a + 95));
      line(X, Y, X + Math.cos(n) * 11, Y + Math.sin(n) * 11, 0.9);
    }
  }
  const d = y + h - 12;
  for (let i = 0; i < w / 18; i++) box(x + i * 18, d, 18, 12, i % 2 ? "#4b5752" : "#39443f", 0.6);
  // pipe runs
  for (const [p, c] of [
    [`M${x} ${y + 76}H668V${y + 100}`, "#7a5a3a"],
    [`M812 ${y + 100}V${y + 40}H1120V${y + 100}`, K.brass],
    [`M1272 ${y + 100}V${y + 58}H1380`, "#4f6b60"],
    [`M700 ${y + 134}H780M1152 ${y + 134}H1240`, "#8d5a3a"],
  ]) {
    ink(p, 14);
    ink(p, 11, c);
    ink(p, 2.4, lt(c, 0.4));
  }
  for (const [a, b] of [
    [668, y + 88],
    [812, y + 88],
    [1120, y + 88],
    [1272, y + 88],
    [740, y + 134],
    [1196, y + 134],
  ])
    box(a - 10, b - 3, 20, 8, "#8d7750", 1);
  // 1 gateway: a boiler door with a guard
  sh(rnd(630, y + 92, 76, d - y - 92, 8), lin(630, 0, 706, 0, "#7f9a8a", "#3f5f50", "#1d332a"), 1.5);
  for (let i = 0; i < 9; i++) disc(636 + i * 8, y + 97, 1.4, K.gold, 0.4);
  disc(668, y + 128, 21, "#22332c", 1.4);
  disc(668, y + 128, 16, rad(668, y + 130, 17, "#fff0b0", "#f08a3c", "#7e2719"), 1.1);
  for (const k of [-8, 0, 8]) line(668 + k, y + 114, 668 + k, y + 142, 2);
  glow(668, y + 128, 58, "#ff9d4a", 0.65);
  gauge(690, y + 106, 6, 0.7);
  plate(668, y + 152, "GATEWAY");
  // 2 booking: a press with rolls of tickets
  box(766, y + 100, 92, d - y - 100, lin(766, 0, 858, 0, "#c4583a", "#8b2f1c"), 1.5);
  hatch(766, y + 130, 92, 32, 3, 0.3);
  box(774, y + 106, 34, 22, "#ffe6a6", 1.1);
  for (let i = 0; i < 3; i++) line(778, y + 111 + i * 6, 804, y + 111 + i * 6, 1);
  disc(838, y + 118, 13, "#ead9ac", 1.2);
  disc(838, y + 118, 8, 0, 0.7);
  disc(838, y + 118, 3, K.wood2);
  ink(`M838 ${y + 131}Q850 ${y + 146} 872 ${y + 142}`, 7);
  ink(`M838 ${y + 131}Q850 ${y + 146} 872 ${y + 142}`, 5, K.paper);
  for (let i = 0; i < 3; i++) disc(776 + i * 9, y + 137, 2.6, [K.gold, K.sage, K.paper][i], 0.8);
  plate(812, y + 152, "BOOKING");
  // 3 kafka: glass tube between them
  sh(rnd(846, y + 28, 240, 24, 12), "rgba(160,205,190,.3)", 1.4);
  line(856, y + 33, 1076, y + 33, 1.4, "rgba(255,255,255,.55)");
  for (const a of [846, 922, 998, 1074]) box(a, y + 25, 10, 30, lin(0, y + 25, 0, y + 55, K.gold, K.brass2), 1);
  plate(966, y + 60, "KAFKA");
  // 4 orders: card sorter
  box(1072, y + 100, 96, d - y - 100, lin(1072, 0, 1168, 0, "#4a8580", "#1c3f3c"), 1.5);
  for (let i = 0; i < 6; i++) {
    box(1079 + i * 14, y + 106, 11, 20, "#12211d", 0.9);
    for (let k = 0; k < 3; k++) box(1080 + i * 14, y + 110 + k * 5, 9, 4, pick([K.paper, K.gold, K.sage]), 0.5);
  }
  gauge(1088, y + 139, 7, 0.4);
  gauge(1108, y + 139, 7, 0.8);
  for (let i = 0; i < 3; i++) {
    line(1128 + i * 12, y + 144, 1130 + i * 12, y + 132, 2.2);
    disc(1130 + i * 12, y + 131, 2.6, K.stamp, 0.7);
  }
  plate(1120, y + 152, "ORDERS");
  // 5 inventory: drawers
  box(1224, y + 92, 98, d - y - 92, K.wood2, 1.5);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 6; i++) {
      box(1228 + i * 15.2, y + 96 + j * 13.6, 13.6, 12, lin(0, y + 96 + j * 13.6, 0, y + 108 + j * 13.6, lt(K.wood, 0.12), K.wood), 0.7);
      disc(1234.6 + i * 15.2, y + 102 + j * 13.6, 1.5, K.gold, 0.4);
    }
  sh(`M1258 ${y + 124}h15v9h-15Z`, K.wood, 1);
  for (let i = 0; i < 4; i++) rect(1260 + i * 3, y + 118, 2.2, 7, i % 2 ? K.paper : K.stamp);
  plate(1272, y + 152, "INVENTORY", 82);
  // engineers
  person(738, d + 4, 66, { coat: "#3d5a6b", hat: "cap", hatc: "#26302d", arm: "hold", item: "can", dir: -1, apron: "#5a4630", tache: 1 });
  person(890, d + 4, 68, { coat: "#6b5a34", hat: "cap", arm: "point", dir: -1, hair: "#7a3420", beard: 1 });
  person(1046, d + 4, 65, { coat: "#3d5a6b", arm: "point", do: "bun", dir: 1, specs: 1, hair: "#6b4426" });
  person(1198, d + 4, 67, { coat: "#5d6b4a", hat: "cap", arm: "hold", item: "paper", dir: 1 });
  person(1346, d + 4, 64, { coat: "#6b5a34", arm: "hip", dir: -1, hair: "#8d8d86", beard: 1, apron: K.wood2 });
  for (const a of [740, 1196, 1344]) {
    line(a, y, a, y + 22, 1.6);
    const b = y + 20;
    {
      sh(`M${a - 11} ${b + 7}q11 -15 22 0Z`, "#2f4a40", 1);
      disc(a, b + 9, 4, "#fff3cf", 0.8);
      glow(a, b + 12, 80, K.lamp, 0.55);
    }
  }
  for (let i = 0; i < 3; i++) oval(968 + i * 2, d - 4 - i * 7, 22 - i * 2, 8, pick([K.wood, "#8a5a33"]), 1);
  shade(x, y, w, h, 0.42);
}
// live parts of the machine room
const GEARS = [
  [946, 1258, 24, 14, "#c79a4b", 1],
  [980, 1240, 15, 9, "#8d5a3a", -1.555],
  [1008, 1262, 20, 12, "#7f9a8a", 1.17],
];

export {
  ROOMS,
  shows,
  words,
  setShows,
  setWords,
  slates,
  urn,
  statue,
  dormer,
  shell,
  mask,
  bulbs,
  sign,
  findBulbs,
  hall,
  seatsFor,
  CZ,
  CITY,
  venues,
  coat,
  mine,
  poster,
  events,
  sconceDown,
  foyer,
  help,
  M,
  plate,
  gauge,
  built,
  GEARS,
};
