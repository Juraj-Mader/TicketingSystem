// Drawing tools: everything is inked on a 2D canvas. `g` is the canvas being drawn on.
/** @type {CanvasRenderingContext2D} */
let g;
// Draw on this context from now on; returns the one before
function drawOn(next) {
  const before = g;
  g = next;
  return before;
}
// The page's display font, as CSS names it
let FONT = "monospace";
function setFont(f) {
  FONT = f;
}
const INK = "#0c1512";
const K = {
  forest: "#1e3a2b",
  f8: "#183022",
  f9: "#12241a",
  stamp: "#c4583a",
  stamp2: "#9c3d25",
  wine: "#6e2219",
  paper: "#f3efe6",
  cream: "#ecdcb6",
  sage: "#a9bfa4",
  sage2: "#6f8a74",
  brass: "#c79a4b",
  brass2: "#8a6429",
  gold: "#f0cd7e",
  wood: "#7b4f2c",
  wood2: "#4c2f1a",
  lamp: "#ffd98a",
  teal: "#24504c",
  navy: "#1b2f3d",
};
function rng(s) {
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let R = rng(1);
function setRandom(r) {
  R = r;
}
function seed(n) {
  R = rng(n);
}
const rr = (a, b) => a + R() * (b - a),
  pick = (a) => a[(R() * a.length) | 0],
  TAU = Math.PI * 2;
const P = (d) => (typeof d === "string" ? new Path2D(d) : d);
const col = (h, a) => {
  const n = parseInt(h.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};
const mix = (a, b, k) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a),
    y = p(b);
  return (
    "#" +
    x
      .map((v, i) =>
        Math.round(v + (y[i] - v) * k)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
};
const dk = (c, k = 0.3) => mix(c, "#0a1210", k),
  lt = (c, k = 0.25) => mix(c, "#fff1cf", k);
function lin(x0, y0, x1, y1, ...st) {
  const q = g.createLinearGradient(x0, y0, x1, y1);
  st.forEach((c, i) => (Array.isArray(c) ? q.addColorStop(c[0], c[1]) : q.addColorStop(i / (st.length - 1), c)));
  return q;
}
function rad(x, y, r, ...st) {
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  st.forEach((c, i) => (Array.isArray(c) ? q.addColorStop(c[0], c[1]) : q.addColorStop(i / (st.length - 1), c)));
  return q;
}
function fill(d, f) {
  g.fillStyle = f;
  g.fill(P(d));
}
function ink(d, w = 1, c = INK) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.stroke(P(d));
}
function sh(d, f, w = 1, c = INK) {
  d = P(d);
  fill(d, f);
  ink(d, w, c);
}
function rect(x, y, w, h, f) {
  g.fillStyle = f;
  g.fillRect(x, y, w, h);
}
function box(x, y, w, h, f, lw = 1, c = INK) {
  rect(x, y, w, h, f);
  g.strokeStyle = c;
  g.lineWidth = lw;
  g.lineJoin = "miter";
  g.strokeRect(x, y, w, h);
}
function line(x, y, X, Y, w = 1, c = INK) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(X, Y);
  g.stroke();
}
function disc(x, y, r, f, lw = 0, c = INK) {
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  if (f) {
    g.fillStyle = f;
    g.fill();
  }
  if (lw) {
    g.strokeStyle = c;
    g.lineWidth = lw;
    g.stroke();
  }
}
function oval(x, y, a, b, f, lw = 0, c = INK, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, a, b, rot, 0, TAU);
  if (f) {
    g.fillStyle = f;
    g.fill();
  }
  if (lw) {
    g.strokeStyle = c;
    g.lineWidth = lw;
    g.stroke();
  }
}
function clip(d, fn) {
  g.save();
  g.clip(P(d));
  fn();
  g.restore();
}
const rp = (x, y, w, h) => {
  const p = new Path2D();
  p.rect(x, y, w, h);
  return p;
};
const rnd = (x, y, w, h, r) => {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  return p;
};
function at(x, y, s, fn, sx = s) {
  g.save();
  g.translate(x, y);
  g.scale(sx, s);
  fn();
  g.restore();
}
function glow(x, y, r, c = K.lamp, a = 0.5) {
  g.save();
  g.globalCompositeOperation = "screen";
  g.fillStyle = rad(x, y, r, [0, col(c, a)], [0.35, col(c, a * 0.38)], [1, col(c, 0)]);
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
  g.restore();
}
// engraver's shading: thin slanted lines, slightly uneven
function hatch(x, y, w, h, gap = 4, a = 0.35, slope = 1, c = INK, lw = 0.6) {
  clip(rp(x, y, w, h), () => {
    g.strokeStyle = col(c, a);
    g.lineWidth = lw;
    g.beginPath();
    for (let i = -h; i < w + h; i += gap) {
      const j = rr(-0.6, 0.6);
      g.moveTo(x + i + j, y + (slope > 0 ? h : 0));
      g.lineTo(x + i + h + j, y + (slope > 0 ? 0 : h));
    }
    g.stroke();
  });
}
function text(s, x, y, z, c, o = {}) {
  g.save();
  g.font = `${o.w || 700} ${z}px ${FONT}`;
  g.textAlign = o.al || "center";
  g.textBaseline = "alphabetic";
  g.fillStyle = c;
  if (o.sp) g.letterSpacing = o.sp + "px";
  g.fillText(s, x, y, o.max);
  g.restore();
}

// ---------- surfaces ----------
function masonry(x, y, w, h, base, bw = 26, bh = 12) {
  clip(rp(x, y, w, h), () => {
    rect(x, y, w, h, dk(base, 0.45));
    let q = 0;
    for (let j = y; j < y + h; j += bh, q++)
      for (let i = x - (q % 2 ? bw / 2 : 0); i < x + w; i += bw) {
        const f = mix(base, pick(["#fff1cf", "#0a1210", base]), rr(0, 0.16));
        rect(i + 0.6, j + 0.6, bw - 1.2, bh - 1.2, f);
        line(i + 1.5, j + bh - 1.4, i + bw - 2, j + bh - 1.4, 0.6, "rgba(0,0,0,.28)");
        line(i + 1.5, j + 1.6, i + bw - 3, j + 1.6, 0.5, "rgba(255,240,205,.16)");
        if (R() < 0.25) line(i + rr(3, bw - 8), j + rr(4, bh - 3), i + rr(8, bw - 3), j + rr(4, bh - 3), 0.5, "rgba(0,0,0,.3)");
      }
  });
}
function planks(x, y, w, h, c, n = 5) {
  const s = h / n;
  for (let i = 0; i < n; i++) {
    rect(x, y + i * s, w, s, mix(c, "#0a1210", rr(0, 0.18) + i * 0.03));
    line(x, y + i * s, x + w, y + i * s, 0.7, "rgba(0,0,0,.5)");
    for (let k = x + rr(0, 60); k < x + w; k += rr(50, 110)) line(k, y + i * s, k, y + i * s + s, 0.6, "rgba(0,0,0,.5)");
  }
}
function wallpaper(x, y, w, h, a, b, kind = "damask", s = 22) {
  clip(rp(x, y, w, h), () => {
    rect(x, y, w, h, a);
    let q = 0;
    for (let j = y; j < y + h + s; j += s * 0.9, q++)
      for (let i = x + (q % 2 ? s / 2 : 0); i < x + w + s; i += s)
        at(i, j, s / 22, () => {
          if (kind === "damask") {
            fill("M0 -9C5 -4 7 0 0 9C-7 0 -5 -4 0 -9Z", b);
            ink("M-7 -2C-10 -8 -4 -9 -3 -5M7 -2C10 -8 4 -9 3 -5M-5 5C-9 9 -10 4 -8 2M5 5C9 9 10 4 8 2", 1, b);
            fill("M0 -4C2 -1 2 1 0 4C-2 1 -2 -1 0 -4Z", a);
          } else if (kind === "stripe") {
            if (q === 0) rect(-5, -h, 10, h * 3, b);
            ink("M0 -4C3 -2 3 2 0 4C-3 2 -3 -2 0 -4", 0.8, mix(a, b, 0.4));
          } else {
            ink("M0 -8L6 0L0 8L-6 0Z", 0.8, b);
            disc(0, 0, 1.4, b);
          }
        });
    rect(x, y, w, h, lin(x, y, x, y + h, "rgba(0,0,0,.45)", "rgba(0,0,0,.02)", "rgba(0,0,0,.18)"));
    rect(x, y, w, h, lin(x, y, x + w, y, "rgba(0,0,0,.35)", "rgba(0,0,0,0)", "rgba(0,0,0,0)", "rgba(0,0,0,.35)"));
  });
}
function wainscot(x, y, w, h, c, pw = 34) {
  box(x, y, w, h, lin(x, y, x, y + h, lt(c, 0.08), dk(c, 0.3)), 0.8);
  const n = Math.round(w / pw),
    s = w / n;
  for (let i = 0; i < n; i++) {
    const a = x + i * s + 4;
    box(a, y + 8, s - 8, h - 15, dk(c, 0.12), 0.7);
    line(a + 2, y + 10, a + s - 10, y + 10, 0.8, lt(c, 0.2));
    line(a + 2, y + 10, a + 2, y + h - 9, 0.8, lt(c, 0.15));
    hatch(a + 3, y + h * 0.55, s - 14, h * 0.28, 3, 0.3);
  }
  rect(x, y, w, 4, lt(c, 0.18));
  line(x, y + 4, x + w, y + 4, 0.7);
  line(x, y + h - 4, x + w, y + h - 4, 0.7);
}
function cornice(x, y, w, h, c = K.cream) {
  rect(x, y, w, h, lin(x, y, x, y + h, lt(c, 0.1), c, dk(c, 0.45)));
  for (let i = x + 2; i < x + w - 3; i += 7) box(i, y + h * 0.45, 4, h * 0.32, lt(c, 0.15), 0.4, "rgba(0,0,0,.6)");
  line(x, y, x + w, y, 0.8);
  line(x, y + h * 0.38, x + w, y + h * 0.38, 0.6, "rgba(0,0,0,.6)");
  line(x, y + h, x + w, y + h, 1);
}
function shade(x, y, w, h, a = 0.5) {
  rect(x, y, w, h * 0.35, lin(x, y, x, y + h * 0.35, `rgba(5,10,9,${a})`, "rgba(5,10,9,0)"));
  rect(x, y, w * 0.16, h, lin(x, y, x + w * 0.16, y, `rgba(5,10,9,${a * 0.8})`, "rgba(5,10,9,0)"));
  rect(x + w * 0.84, y, w * 0.16, h, lin(x + w * 0.84, y, x + w, y, "rgba(5,10,9,0)", `rgba(5,10,9,${a * 0.8})`));
}
function picture(x, y, w, h, fn) {
  rect(x + 2, y + 3, w, h, "rgba(0,0,0,.35)");
  box(x, y, w, h, lin(x, y, x + w, y + h, K.gold, K.brass2, K.brass), 1);
  box(x + 3.5, y + 3.5, w - 7, h - 7, "#20302a", 0.7);
  clip(rp(x + 4, y + 4, w - 8, h - 8), () => fn(x + 4, y + 4, w - 8, h - 8));
  for (const [a, b] of [
    [x, y],
    [x + w, y],
    [x, y + h],
    [x + w, y + h],
  ])
    disc(a, b, 2.4, K.gold, 0.6);
}
function sconce(x, y, s = 1) {
  at(x, y, s, () => {
    ink("M0 6Q-9 10 -9 1M0 6Q9 10 9 1M0 -2V14", 1.8, K.brass2);
    ink("M0 6Q-9 10 -9 1M0 6Q9 10 9 1M0 -2V14", 0.9, K.gold);
    for (const i of [-9, 9]) sh(`M${i - 5} 1L${i - 3} -8H${i + 3}L${i + 5} 1Z`, lin(0, -8, 0, 1, "#fff3cf", K.lamp), 0.7);
  });
  glow(x, y - 3 * s, 60 * s, K.lamp, 0.55);
}
function plant(x, y, h, pattern = 3) {
  const o = R;
  seed(pattern);
  at(x, y, h / 100, () => {
    for (let i = 0; i < 15; i++) {
      const a = -Math.PI / 2 + (i - 7) * 0.2 + rr(-0.06, 0.06),
        L = rr(48, 72),
        X = Math.cos(a) * L,
        Y = -22 + Math.sin(a) * L,
        m = [X * 0.45, -22 + (Y + 22) * 0.95];
      const c = pick(["#2f5d3e", "#3d7049", "#24492f", "#4f8155"]);
      ink(`M0 -22Q${m} ${X} ${Y + 14}`, 1.4, "#1b3524");
      for (let k = 0.3; k <= 1; k += 0.1) {
        const u = 1 - k,
          px = 2 * u * k * m[0] + k * k * X,
          py = u * u * -22 + 2 * u * k * m[1] + k * k * (Y + 14);
        for (const s of [-1, 1]) ink(`M${px} ${py}q${s * 4} 1 ${s * 7 * (1.2 - k * 0.5)} ${7}`, 1.8, c);
      }
    }
    sh("M-13 -22H13L9 0H-9Z", lin(-13, 0, 13, 0, lt(K.stamp, 0.2), K.stamp, K.wine), 1.4);
    box(-15, -26, 30, 6, lin(-15, 0, 15, 0, lt(K.stamp, 0.2), K.stamp2), 1.2);
    ink("M-9 -14Q0 -9 10 -14", 1, K.gold);
  });
  setRandom(o);
}
function chandelier(x, y, s = 1, tiers = 2) {
  at(x, y, s, () => {
    line(0, -40, 0, 0, 2, K.brass2);
    for (let q = 0; q < tiers; q++) {
      const w = q ? 20 : 40,
        b = q ? -13 : 2;
      for (let i = -3; i <= 3; i++) {
        const X = (i / 3) * w,
          Y = b - Math.abs(i) * 2.2;
        ink(`M0 ${b + 10}Q${X * 0.7} ${b + 15} ${X} ${Y}`, 1.6, K.brass2);
        ink(`M0 ${b + 10}Q${X * 0.7} ${b + 15} ${X} ${Y}`, 0.7, K.gold);
        rect(X - 1.3, Y - 7, 2.6, 7, "#fff5da");
        fill(`M${X} ${Y - 13}Q${X + 3} ${Y - 8} ${X} ${Y - 7}Q${X - 3} ${Y - 8} ${X} ${Y - 13}`, "#fffbe8");
        for (let k = 1; k < 4; k++) disc(X, Y + k * 3.4, 1.1, "#dff0e6", 0.3);
      }
      for (let i = -6; i <= 6; i++) disc((i / 6) * w * 0.9, b + 13 - Math.abs(i) * 1.1, 1, "#e9f5ea", 0.25);
    }
    sh("M-5 10Q0 26 5 10Z", K.gold, 0.9);
    disc(0, 21, 2.2, "#dff0e6", 0.6);
  });
  glow(x, y - 4 * s, 110 * s, K.lamp, 0.55);
  glow(x, y - 6 * s, 40 * s, "#fff1cf", 0.6);
}
function book(x, y, w, h) {
  box(x, y - h, w, h, pick([K.stamp2, K.forest, K.brass2, K.navy, K.wine, K.teal, "#5a4a34"]), 0.6);
  line(x + 0.8, y - h * 0.78, x + w - 0.8, y - h * 0.78, 0.7, K.gold);
  line(x + 0.8, y - h * 0.2, x + w - 0.8, y - h * 0.2, 0.7, K.gold);
}
function gear(x, y, r, n, c, a = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  const p = new Path2D();
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU,
      d = TAU / n;
    for (const [k, q] of [
      [0, r * 0.86],
      [0.18, r],
      [0.45, r],
      [0.63, r * 0.86],
    ])
      p[i || k ? "lineTo" : "moveTo"](Math.cos(t + k * d) * q, Math.sin(t + k * d) * q);
  }
  p.closePath();
  sh(p, c, 1);
  disc(0, 0, r * 0.62, dk(c, 0.25), 0.8);
  for (let i = 0; i < 5; i++) {
    g.rotate(TAU / 5);
    rect(-r * 0.07, -r * 0.64, r * 0.14, r * 0.64, c);
  }
  disc(0, 0, r * 0.2, lt(c, 0.2), 1);
  g.restore();
}

// ---------- people: small, inked, dressed for the theatre ----------
function headOf(o) {
  const s = o.skin || "#e0b08c",
    h = o.hair || "#2b1c14";
  if (o.do === "long") sh("M-6 -4Q-9 6 -7 13Q-2 15 1 11L1 -4Z", h, 0.9);
  if (o.do === "bun") disc(-6.4, -3.5, 3.3, h, 0.9);
  sh("M-2.4 4H2.6V10H-2.4Z", dk(s, 0.18), 0.7);
  sh("M-5 -2C-5 -8 4.6 -9 5 -3L6.9 .8Q7 1.7 5.2 1.9L4.9 4.4Q4 7.4 .6 7.4C-3.4 7 -5 3 -5 -2Z", lin(-5, 0, 6, 0, dk(s, 0.2), s), 0.9);
  disc(3, -0.7, 0.75, INK);
  line(1.7, -2.6, 4.3, -2.7, 0.7, h);
  line(3.1, 4.2, 4.8, 4, 0.7, "#7d3524");
  oval(1.6, 2.4, 1.5, 1, "rgba(196,88,58,.35)");
  if (o.do === "bald") fill("M-5.2 -2C-6 2 -4.6 4 -4 5L-3 -1Z", h);
  else sh("M-5.3 4C-7.4 -3 -6 -9.4 .6 -9.4C4.6 -9.4 6 -6.6 5 -4.6Q1 -5 -1 -3.8Q-1.4 1 -3 2Z", h, 0.8);
  disc(-1.6, 0.6, 1.3, dk(s, 0.1), 0.5);
  if (o.beard) fill("M-2.6 2.4Q0 4 4.8 2.8L5 5Q4 9.6 .4 9.2Q-2.8 7 -2.6 2.4Z", h);
  if (o.tache) fill("M2 2.8Q4 1.8 6 3.4Q4 4 2 3.8Z", h);
  if (o.specs) {
    disc(3.1, -0.6, 1.9, 0, 0.7);
    line(1.2, -0.6, -2, -0.4, 0.6);
  }
  const H = o.hatc || "#1a1f1d";
  if (o.hat === "top") {
    sh("M-5 -7.5L-5.4 -19Q0 -21 5.4 -19L5 -7.5Z", lin(-5, 0, 5, 0, lt(H, 0.2), H), 0.9);
    rect(-5, -10.5, 10, 2.4, K.stamp2);
    oval(0, -7.2, 8.6, 1.8, H, 0.9);
  }
  if (o.hat === "bowler") {
    sh("M-5.4 -7C-6 -15 6 -15 5.4 -7Z", H, 0.9);
    rect(-5.3, -8.8, 10.6, 1.6, K.brass2);
    oval(0, -6.8, 8, 1.6, H, 0.9);
  }
  if (o.hat === "fedora") {
    sh("M-5.6 -6.6L-4.4 -13.5Q0 -11.5 4.4 -13.5L5.6 -6.6Z", H, 0.9);
    rect(-5.4, -8.6, 10.8, 2, INK);
    oval(0.6, -6.2, 9.4, 1.8, H, 0.9, INK, 0.06);
  }
  if (o.hat === "cloche") {
    sh("M-6.6 -.5C-7.4 -13 5.6 -13.6 6.2 -4Q0 -4.6 -6.6 -.5Z", H, 0.9);
    ink("M-6.4 -3.4Q0 -7.4 6 -6.6", 1.4, K.gold);
    disc(-3.6, -5.4, 1.7, K.stamp, 0.5);
  }
  if (o.hat === "cap") {
    sh("M-6 -5C-6.4 -11 5 -12 5.6 -6Z", H, 0.9);
    sh("M3.6 -6.6Q9 -6.6 9.4 -4.6L3.6 -4.8Z", H, 0.8);
  }
  if (o.hat === "pill") {
    box(-4.6, -13, 9.2, 6, H, 0.9);
    line(-4.6, -9, 4.6, -9, 1, K.gold);
  }
  if (o.hat === "helmet") {
    sh("M-6.4 1C-8 -12 6 -13 6.4 -3L1 -3.4L-1 1Z", H, 0.9);
    line(5.8, -1, 2, 4.5, 0.8, "#ccc");
  }
  if (o.hat === "wreath") for (let i = -5; i < 6; i += 2) disc(i, -8 + Math.abs(i) * 0.4, 1.6, pick([K.stamp, K.gold, K.paper]), 0.4);
}
function limb(pts, w, c, hand, s) {
  const d = "M" + pts.map((p) => p.join(" ")).join("L");
  ink(d, w + 1.9);
  ink(d, w, c);
  if (hand) {
    const [x, y] = pts.at(-1);
    disc(x, y, 2.3, s || "#e0b08c", 0.7);
  }
}
// standing visitor: x,y = feet, h = height
function person(x, y, h, o = {}) {
  const c = o.coat || K.forest,
    d = o.dir || 1;
  at(
    x,
    y,
    h / 100,
    () => {
      oval(0, 0, 14, 2, "rgba(0,0,0,.35)");
      const arm = {
        down: [
          [8, -74],
          [12, -60],
          [10, -46],
        ],
        hold: [
          [7, -74],
          [11, -61],
          [19, -60],
        ],
        wave: [
          [7, -75],
          [15, -84],
          [19, -97],
        ],
        point: [
          [7, -74],
          [18, -76],
          [31, -82],
        ],
        hip: [
          [8, -74],
          [17, -62],
          [8, -54],
        ],
        desk: [
          [7, -73],
          [13, -62],
          [22, -58],
        ],
      };
      const f = o.far || (o.kind === "gown" ? "hold" : "down");
      limb(
        arm[f].map(([a, b]) => [f === "down" || f === "hip" ? -a : a - 2, b]),
        5,
        dk(c, 0.25),
        1,
        o.skin,
      );
      if (o.kind === "gown") {
        sh(
          "M-6 -77Q-9 -66 -5.4 -56C-10 -40 -15 -20 -18 -1Q-2 3 17 -1C14 -22 9 -42 5.6 -56Q8.4 -68 6 -77Q0 -73 -6 -77Z",
          lin(-16, 0, 16, 0, dk(c, 0.3), c, lt(c, 0.18)),
          1.2,
        );
        for (const [a, b] of [
          [-4, -12],
          [-1, -5],
          [2, 3],
          [4, 10],
        ])
          ink(`M${a} -52Q${(a + b) / 2} -28 ${b} -3`, 0.8, dk(c, 0.5));
        ink("M-5.4 -56Q0 -53 5.6 -56", 1.6, K.gold);
        if (o.stole) sh("M-9 -76Q0 -70 9 -76Q13 -66 8 -58Q0 -66 -8 -58Q-13 -66 -9 -76Z", o.stole, 1);
      } else {
        const long = o.kind === "long";
        sh("M-9 -38L-8 -4H-2.4L-.4 -36Z", o.leg || "#232a28", 1);
        sh("M.6 -36L2 -4H7.6L9 -38Z", o.leg || "#2a322f", 1);
        sh("M-9 0V-4H-2Q0 -2 .4 0Z", INK);
        sh("M1.4 0V-4H8.2Q11 -2 11.4 0Z", INK);
        const b = long ? -20 : -37;
        sh(
          `M-9 -79C-13.4 -77 -14 -70 -13 -58L-13.4 ${b}Q0 ${b + 4} 12.6 ${b}L12 -58C13.4 -70 12.4 -77 8 -79Q0 -82 -9 -79Z`,
          lin(-13, 0, 13, 0, dk(c, 0.35), c, lt(c, 0.14)),
          1.2,
        );
        sh("M-3.4 -80L.8 -64L5.4 -80Z", o.shirt || "#efe6d2", 0.8);
        fill("M.2 -78L-1 -67L1 -63L2.6 -67L1.6 -78Z", o.tie || K.stamp);
        ink("M-3.6 -80L-6.4 -69L.8 -62L8 -69L5.6 -80", 1, dk(c, 0.6));
        line(1, -62, 1, b + 2, 0.9, dk(c, 0.6));
        for (let i = -58; i < b - 4; i += 8) disc(3.4, i, 0.9, K.gold, 0.3);
        ink(`M-9 -56L-8 ${b + 2}M8 -52L8.6 ${b + 2}M-8 -48h5M5 -48h5`, 0.7, dk(c, 0.55));
        if (o.scarf) sh("M-5 -81Q1 -76 6.6 -81L6 -76Q4 -74 3.4 -60L-1 -60L-1 -75Q-5 -77 -5 -81Z", o.scarf, 0.9);
      }
      if (o.apron) sh("M-7 -62H8L10 -30Q0 -26 -9 -30Z", o.apron, 0.9);
      at(0, -90, 1, () => headOf(o));
      const n = o.arm || "down";
      limb(arm[n], 5.4, o.kind === "gown" && !o.stole ? o.skin || "#e0b08c" : c, 1, o.skin);
      const [X, Y] = arm[n].at(-1);
      if (o.item === "bag") {
        ink(`M${X - 3} ${Y + 6}Q${X} ${Y - 4} ${X + 4} ${Y + 6}`, 1);
        sh(rnd(X - 6, Y + 5, 13, 9, 2), o.itemc || K.wine, 1);
        disc(X, Y + 8, 1.1, K.gold);
      }
      if (o.item === "ticket") sh(`M${X} ${Y - 6}l12 -3l2 8l-12 3Z`, K.paper, 0.8);
      if (o.item === "cane") {
        line(X, Y, X + 3, -1, 1.8);
        disc(X, Y - 1, 2, K.gold, 0.6);
      }
      if (o.item === "paper") {
        sh(`M${X - 2} ${Y - 12}l15 -2v18l-15 2Z`, K.paper, 0.8);
        for (let i = 0; i < 4; i++) line(X, Y - 8 + i * 4, X + 10, Y - 9.4 + i * 4, 0.6, "#777");
      }
      if (o.item === "flowers") for (let i = 0; i < 9; i++) disc(X + rr(-4, 8), Y - rr(3, 12), 2.2, pick([K.stamp, K.paper, K.gold]), 0.4);
      if (o.item === "stick") line(X, Y, X + 34, Y - 20, 1.6, K.wood);
      if (o.item === "can") {
        box(X - 1, Y - 2, 9, 8, K.brass, 0.8);
        line(X + 8, Y, X + 16, Y - 6, 1.2);
      }
    },
    (h / 100) * d,
  );
}
// moving body on stage, from joints
const POSE = {
  stand: {
    hd: [1, -90],
    s: [0, -78],
    p: [0, -48],
    k1: [-4, -25],
    f1: [-5, -1],
    k2: [5, -25],
    f2: [7, -1],
    e1: [-10, -64],
    h1: [-8, -50],
    e2: [10, -64],
    h2: [11, -50],
  },
  skate: {
    hd: [15, -77],
    s: [8, -66],
    p: [-6, -44],
    k1: [-17, -25],
    f1: [-33, -8],
    k2: [9, -27],
    f2: [3, -3],
    e1: [-2, -49],
    h1: [13, -36],
    e2: [17, -52],
    h2: [25, -41],
  },
  jump: {
    hd: [1, -96],
    s: [0, -84],
    p: [-2, -54],
    k1: [-12, -37],
    f1: [-23, -24],
    k2: [10, -39],
    f2: [4, -19],
    e1: [-12, -72],
    h1: [-19, -60],
    e2: [10, -98],
    h2: [15, -114],
  },
  arab: {
    hd: [5, -92],
    s: [2, -80],
    p: [0, -52],
    k1: [-21, -55],
    f1: [-43, -63],
    k2: [1, -26],
    f2: [0, 0],
    e1: [-12, -84],
    h1: [-25, -83],
    e2: [15, -89],
    h2: [29, -97],
  },
  pir: {
    hd: [1, -92],
    s: [0, -80],
    p: [0, -52],
    k1: [14, -37],
    f1: [3, -27],
    k2: [0, -26],
    f2: [0, 0],
    e1: [-13, -95],
    h1: [-3, -111],
    e2: [13, -95],
    h2: [4, -111],
  },
  play: {
    hd: [2, -90],
    s: [0, -78],
    p: [0, -48],
    k1: [-7, -25],
    f1: [-11, -1],
    k2: [7, -25],
    f2: [10, -1],
    e1: [-12, -66],
    h1: [-4, -53],
    e2: [11, -68],
    h2: [20, -63],
  },
  sit: {
    hd: [3, -72],
    s: [0, -60],
    p: [-3, -31],
    k1: [11, -31],
    f1: [9, -1],
    k2: [15, -30],
    f2: [15, -1],
    e1: [6, -46],
    h1: [18, -40],
    e2: [10, -48],
    h2: [21, -45],
  },
  cond: {
    hd: [0, -90],
    s: [0, -78],
    p: [0, -48],
    k1: [-4, -25],
    f1: [-5, -1],
    k2: [4, -25],
    f2: [5, -1],
    e1: [-13, -82],
    h1: [-22, -96],
    e2: [13, -80],
    h2: [24, -90],
  },
  cheer: {
    hd: [0, -90],
    s: [0, -78],
    p: [0, -48],
    k1: [-8, -25],
    f1: [-12, -1],
    k2: [8, -26],
    f2: [12, -1],
    e1: [-11, -90],
    h1: [-14, -108],
    e2: [11, -90],
    h2: [15, -107],
  },
  dance: {
    hd: [2, -90],
    s: [0, -78],
    p: [1, -49],
    k1: [-9, -28],
    f1: [-18, -9],
    k2: [4, -25],
    f2: [2, 0],
    e1: [-14, -70],
    h1: [-5, -58],
    e2: [12, -91],
    h2: [17, -108],
  },
};
function fig(x, y, h, pose, o = {}) {
  const j = POSE[pose],
    t = o.top || K.stamp,
    l = o.leg || "#26302d";
  at(
    x,
    y,
    h / 100,
    () => {
      oval(0, 0, 15, 2, "rgba(0,0,0,.35)");
      const S = (a, k) => [a[0] + k, a[1]];
      limb([S(j.s, -5), j.e1, j.h1], 4.8, dk(t, 0.25), 1, o.skin);
      limb([S(j.p, -3), j.k1, j.f1], 6.4, dk(l, 0.2));
      limb([S(j.p, 3), j.k2, j.f2], 6.6, l);
      for (const f of [j.f1, j.f2]) {
        sh(`M${f[0] - 3} ${f[1] + 1}v-4h5q4 1 5 4Z`, o.shoe || INK, 0.7);
        if (o.skates) line(f[0] - 4, f[1] + 3, f[0] + 8, f[1] + 3, 1.4, "#d8e2df");
      }
      const [a, b] = [j.s, j.p];
      sh(
        `M${a[0] - 8} ${a[1] - 1}Q${a[0]} ${a[1] - 5} ${a[0] + 8} ${a[1] - 1}L${b[0] + 7} ${b[1] + 2}Q${b[0]} ${b[1] + 5} ${b[0] - 7} ${b[1] + 2}Z`,
        lin(a[0] - 9, 0, a[0] + 9, 0, dk(t, 0.25), t, lt(t, 0.15)),
        1.1,
      );
      if (o.stripe) line((a[0] + b[0]) / 2 - 6, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2 + 7, (a[1] + b[1]) / 2, 3.4, o.stripe);
      if (o.no) text(o.no, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 4, 10, o.stripe ? INK : K.paper);
      if (o.skirt) {
        sh(
          `M${b[0] - 6} ${b[1] - 5}Q${b[0] - 20} ${b[1] + 12} ${b[0] - 23} ${b[1] + 24}Q${b[0]} ${b[1] + 31} ${b[0] + 23} ${b[1] + 22}Q${b[0] + 18} ${b[1] + 8} ${b[0] + 6} ${b[1] - 5}Z`,
          lin(-20, 0, 20, 0, dk(o.skirt, 0.25), o.skirt, lt(o.skirt, 0.2)),
          1.1,
        );
        for (const k of [-12, -5, 3, 11]) ink(`M${b[0] + k * 0.3} ${b[1] - 2}L${b[0] + k * 1.4} ${b[1] + 25}`, 0.7, dk(o.skirt, 0.5));
      }
      if (o.tutu) {
        for (let i = 0; i < 3; i++) oval(b[0], b[1] + 2 + i * 2, 24 - i * 3, 5, col(o.tutu, 0.75), 0.8);
      }
      g.save();
      g.translate(...j.hd);
      headOf(o);
      g.restore();
      if (o.prop) o.prop(j);
      limb([S(j.s, 5), j.e2, j.h2], 5, t, 1, o.skin);
    },
    (h / 100) * (o.dir || 1),
  );
}

export {
  g,
  drawOn,
  FONT,
  setFont,
  INK,
  K,
  rng,
  R,
  setRandom,
  seed,
  rr,
  pick,
  TAU,
  P,
  col,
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
  book,
  gear,
  headOf,
  limb,
  person,
  POSE,
  fig,
};
