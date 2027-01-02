import {
  g,
  INK,
  K,
  R,
  setRandom,
  seed,
  rr,
  pick,
  TAU,
  col,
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
  rnd,
  at,
  glow,
  text,
  planks,
  gear,
  person,
  fig,
} from "./kit";
// One painted set per event. Stage space: 440 x 250, floor line at 226.
const floor = (a = "#8a5a33", y = 204) => {
  planks(0, y, 440, 46, a, 5);
  rect(0, y, 440, 46, lin(0, y, 0, 250, "rgba(255,220,150,.2)", "rgba(0,0,0,.25)"));
};
const beam = (x, X, c, a = 0.4, w = 46) => {
  g.save();
  g.globalCompositeOperation = "screen";
  fill(`M${x - 3} -4H${x + 3}L${X + w} 226H${X - w}Z`, lin(x, 0, X, 226, col(c, a), col(c, a * 0.12)));
  oval(X, 224, w, 7, col(c, a * 0.7));
  g.restore();
};
const hockey = { skates: 1, do: 0 };
function stick(j, s = 1) {
  const [x, y] = j.h2;
  line(x - 9 * s, y - 14, x + 20 * s, y + 36, 2.2);
  line(x - 9 * s, y - 14, x + 20 * s, y + 36, 1.2, K.wood);
  line(x + 20 * s, y + 36, x + 31 * s, y + 37, 3.4);
  line(x + 20 * s, y + 36, x + 31 * s, y + 37, 2, "#c99a62");
}
function goal(x, y, d = 1) {
  at(
    x,
    y,
    1,
    () => {
      for (let i = 0; i < 7; i++) {
        line(i * 6, -40 + i * 1.2, i * 7 + 4, -2, 0.6, "rgba(255,255,255,.65)");
        line(0, -40 + i * 6, 44, -34 + i * 5, 0.6, "rgba(255,255,255,.65)");
      }
      ink("M0 0V-42H40L48 0", 3.4);
      ink("M0 0V-42H40L48 0", 2, K.stamp);
    },
    d,
  );
}
function cloud(x, y, w, h, pattern) {
  const o = R;
  seed(pattern);
  const p = new Path2D();
  const n = 9;
  p.moveTo(x - w / 2, y);
  let X = x - w / 2;
  for (let i = 0; i < n; i++) {
    const s = w / n,
      H = h * Math.sin(((i + 0.7) / (n + 0.6)) * Math.PI) * rr(0.65, 1.1);
    p.bezierCurveTo(X - s * 0.2, y - H * 1.15, X + s * 1.1, y - H * 1.25, X + s, y - H * 0.5 * (i < n - 1 ? 1 : 0));
    X += s;
  }
  p.closePath();
  fill(p, lin(x, y - h, x, y, "#e8b98a", "#a9785f", "#4b5a55"));
  clip(p, () => {
    for (let i = 0; i < h; i += 3.4) {
      const k = i / h;
      ink(`M${x - w / 2} ${y - i}Q${x} ${y - i - 4 + rr(-2, 2)} ${x + w / 2} ${y - i}`, 0.7, `rgba(20,32,30,${0.5 - k * 0.45})`);
    }
  });
  ink(p, 1, "rgba(12,21,18,.65)");
  setRandom(o);
}
function crowd(y, n, pattern) {
  const o = R;
  seed(pattern);
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < n; i++) {
      const x = (i * 440) / n + rr(-3, 3) + r * 4,
        Y = y + r * 9;
      sh(`M${x - 6} ${Y + 10}q0 -9 6 -9q6 0 6 9Z`, pick([K.forest, K.navy, K.wine, "#5a4630", K.teal, K.stamp2]), 0.6);
      disc(x, Y - 2, 3.4, pick(["#e0b08c", "#c98f68", "#f0c8a6", "#8d5a3c"]), 0.6);
      if (R() < 0.3) ink(`M${x + 4} ${Y + 3}l4 -11`, 2, "#e0b08c");
    }
  setRandom(o);
}
const SETS = {
  2() {
    // all-stars by the Danube
    rect(0, 0, 440, 250, lin(0, 0, 0, 200, "#15323f", "#3f6c70", "#e6a86a"));
    for (let i = 0; i < 50; i++) disc((i * 53) % 440, (i * 37) % 90, 0.9, "rgba(255,250,225,.8)");
    ink("M60 170L92 40M118 170L96 40", 5, "#22383a");
    oval(94, 38, 38, 8, "#dfe5d2", 1.1);
    oval(94, 34, 30, 4, K.lamp, 0.7);
    for (let i = 0; i < 9; i++) line(94, 46, 94 + i * 42, 150, 0.9);
    rect(0, 148, 440, 7, "#22383a");
    rect(0, 155, 440, 30, lin(0, 155, 0, 185, "#4b8083", "#23484c"));
    for (let i = 0; i < 26; i++)
      line((i * 41) % 430, 158 + (i % 5) * 5, ((i * 41) % 430) + 16, 158 + (i % 5) * 5, 0.9, "rgba(255,220,150,.55)");
    box(0, 176, 440, 16, K.paper, 1);
    rect(0, 186, 440, 3, K.stamp);
    for (let i = 0; i < 8; i++) text(["DUNAJ", "★", "PERFORA", "★"][i % 4], 28 + i * 56, 185, 8, K.forest);
    rect(0, 192, 440, 58, lin(0, 192, 0, 250, "#eef5f0", "#b9d2cf"));
    oval(220, 222, 74, 14, 0, 2.4, "rgba(196,88,58,.8)");
    line(220, 192, 220, 250, 3, "rgba(196,88,58,.8)");
    for (let i = 0; i < 22; i++) ink(`M${(i * 71) % 430} ${200 + ((i * 13) % 44)}q12 -4 26 1`, 0.7, "rgba(60,100,110,.5)");
    goal(22, 214);
    goal(418, 214, -1);
    fig(150, 232, 82, "skate", {
      ...hockey,
      top: K.stamp,
      leg: "#26302d",
      stripe: K.paper,
      no: "9",
      hat: "helmet",
      hatc: K.stamp2,
      prop: (j) => stick(j),
    });
    fig(292, 230, 82, "skate", {
      ...hockey,
      dir: -1,
      top: K.navy,
      leg: "#2c3a40",
      stripe: K.gold,
      no: "7",
      hat: "helmet",
      hatc: K.navy,
      prop: (j) => stick(j),
    });
    fig(372, 214, 66, "skate", { ...hockey, dir: -1, top: K.navy, hat: "helmet", hatc: K.navy, prop: (j) => stick(j) });
    fig(80, 212, 66, "skate", { ...hockey, top: K.stamp, hat: "helmet", hatc: K.stamp2, prop: (j) => stick(j) });
    oval(222, 234, 4, 1.8, INK);
    beam(30, 170, "#fff1cf", 0.4);
    beam(410, 280, "#fff1cf", 0.4);
  },
  10() {
    // late jazz in Lucerna
    rect(0, 0, 440, 250, lin(0, 0, 0, 220, "#2a1330", "#57203a", "#a34a35"));
    for (let i = 0; i < 9; i++) {
      sh(`M${i * 55 - 10} 204V70Q${i * 55 + 17} 26 ${i * 55 + 45} 70V204Z`, lin(0, 40, 0, 204, "#3a1830", "#6d2a38"), 1);
      ink(`M${i * 55} 204V74Q${i * 55 + 17} 40 ${i * 55 + 35} 74V204`, 1.1, K.brass);
    }
    for (let i = 0; i < 7; i++) {
      const x = 34 + i * 62,
        y = 20 + (i % 2) * 14;
      line(x, 0, x, y, 1.2);
      sh(`M${x - 9} ${y + 13}q0 -14 9 -14q9 0 9 14Z`, K.gold, 0.9);
      disc(x, y + 14, 4, "#fff6da", 0.6);
      glow(x, y + 15, 34, K.lamp, 0.6);
    }
    floor("#5d3220");
    sh("M30 214V160Q30 150 42 150H122Q136 150 132 164L118 176V214H110V184H40V214Z", "#141b1a", 1.4);
    rect(40, 172, 64, 6, K.paper);
    for (let i = 0; i < 16; i++) line(42 + i * 4, 172, 42 + i * 4, 176, 1.7);
    ink("M44 150L60 112Q100 106 128 150", 2.4);
    fill("M46 150L62 114Q100 110 125 150Z", "#22302c");
    fig(92, 226, 78, "sit", { top: "#26302d", dir: -1, hat: "fedora", tache: 1 });
    fig(212, 230, 88, "play", {
      top: K.wine,
      leg: "#26302d",
      hat: "fedora",
      hatc: "#3a2417",
      skin: "#8d5a3c",
      prop: () => {
        ink("M9 -68Q17 -66 18 -48Q18 -30 28 -32Q36 -34 35 -46", 7);
        ink("M9 -68Q17 -66 18 -48Q18 -30 28 -32Q36 -34 35 -46", 4.6, K.gold);
        sh("M29 -46L42 -54L40 -40Z", K.gold, 1);
      },
    });
    fig(300, 226, 88, "stand", {
      top: K.forest,
      hair: "#8d8d86",
      beard: 1,
      prop: () => {
        sh("M13 -2q-13 -10 -6 -24q-6 -10 3 -17q8 -6 16 0q9 7 3 17q7 14 -6 24Z", "#a5622f", 1.3);
        line(18, -44, 18, -108, 4.4);
        line(18, -44, 18, -108, 2.6, K.wood2);
        disc(18, -110, 4, K.wood2, 1);
        for (const k of [-1, 1]) line(18 + k, -100, 18 + k, -8, 0.5, "#eee");
      },
    });
    disc(384, 196, 24, K.paper, 1.4);
    disc(384, 196, 20, 0, 3, K.stamp);
    text("JAZZ", 384, 200, 10, K.wine);
    disc(354, 190, 12, K.stamp, 1.1);
    disc(414, 190, 12, K.stamp, 1.1);
    for (const [x, y] of [
      [350, 158],
      [420, 154],
    ]) {
      line(x, y, x, 214, 1.5);
      oval(x, y, 18, 3.4, K.gold, 0.9, INK, 0.12);
    }
    fig(386, 188, 74, "cheer", { top: "#26302d", skin: "#c98f68", tache: 1 });
    beam(220, 212, "#ffd98a", 0.5, 40);
  },
  4() {
    // thunder and silence
    rect(0, 0, 440, 250, lin(0, 0, 0, 190, "#0e1a26", "#2c4552", "#7f9488"));
    cloud(90, 60, 220, 44, 3);
    cloud(330, 46, 260, 48, 6);
    ink("M150 58L138 92L152 94L132 142", 4.4, "#7f9488");
    ink("M150 58L138 92L152 94L132 142", 2.2, "#fff6da");
    glow(142, 94, 110, "#dfe9ff", 0.55);
    box(322, 64, 30, 120, lin(322, 0, 352, 0, "#fffaf0", "#b9a98a"), 1.3);
    for (let i = 0; i < 3; i++) rect(322, 80 + i * 36, 30, 16, K.stamp);
    sh("M316 64H358L352 54H322Z", K.wood2, 1);
    box(325, 34, 24, 20, "#ffe9a8", 1.1);
    line(337, 34, 337, 54, 1);
    sh("M320 34Q337 14 354 34Z", K.stamp2, 1.2);
    glow(337, 44, 130, "#ffe9a8", 0.8);
    g.save();
    g.globalCompositeOperation = "screen";
    fill("M330 44L-20 10V96Z", lin(330, 0, 0, 0, "rgba(255,233,168,.6)", "rgba(255,233,168,0)"));
    g.restore();
    for (let l = 0; l < 4; l++) {
      let d = `M-10 ${164 + l * 15}`;
      for (let i = 0; i < 10; i++) d += `q12 ${-20 + l * 2} 26 -8q-6 8 4 10q10 3 20 -2`;
      sh(d + `V250H-10Z`, ["#2d5560", "#3b6a70", "#234650", "#17333c"][l], 1.2);
      if (l === 2) {
        sh("M184 186Q190 206 214 206H250Q268 204 274 184Z", K.wood, 1.4);
        line(230, 186, 230, 128, 2.4);
        sh("M234 130Q262 152 236 178Z", K.paper, 1.1);
        fig(212, 204, 46, "stand", { top: K.stamp });
      }
    }
    box(-4, 216, 448, 34, lin(0, 216, 0, 250, "#6b4a2f", "#2f1d12"), 1);
    for (let i = 0; i < 11; i++) line(i * 42, 216, i * 42 - 6, 250, 1.1);
    fig(108, 234, 88, "stand", { top: "#4a5a52", leg: "#26302d", beard: 1, hair: "#a8a89c", hat: "cap", hatc: K.navy });
    fig(160, 234, 80, "dance", { top: K.wine, skirt: K.wine, do: "long", hair: "#7a3420" });
    fig(300, 236, 60, "cheer", { top: K.gold, hair: "#b98a4d" });
  },
  3() {
    // steel derby
    rect(0, 0, 440, 250, lin(0, 0, 0, 200, "#1b1a1c", "#3b2a26", "#7e3a20"));
    for (let j = 0; j < 2; j++)
      for (let i = -1; i < 9; i++)
        ink(
          `M${i * 56} ${8 + j * 34}L${i * 56 + 28} ${34 + j * 34}L${i * 56 + 56} ${8 + j * 34}M${i * 56} ${8 + j * 34}H${i * 56 + 56}M${i * 56} ${36 + j * 34}H${i * 56 + 56}`,
          2.6,
          "#6b7a78",
        );
    sh("M176 40H264L248 92H192Z", "#4b5752", 1.5);
    fill("M196 92H244V98H196Z", "#ffb45a");
    ink("M220 96V170", 8, "#f08a3c");
    ink("M220 96V170", 4, "#ffe9a8");
    glow(220, 120, 120, "#ff9d4a", 0.8);
    for (let i = 0; i < 60; i++) {
      const a = i * 2.4,
        r = 14 + i * 1.7;
      line(
        220 + Math.cos(a) * r,
        150 + Math.sin(a) * r * 0.6,
        220 + Math.cos(a) * (r + 5),
        150 + Math.sin(a) * (r + 5) * 0.6,
        1.1,
        "#ffd98a",
      );
    }
    crowd(140, 36, 5);
    box(0, 174, 440, 18, "#cfd8d2", 1);
    rect(0, 186, 440, 3, K.gold);
    rect(0, 192, 440, 58, lin(0, 192, 0, 250, "#f4efe0", "#c9b9a4"));
    oval(220, 224, 60, 12, 0, 2.4, K.stamp);
    fig(176, 234, 90, "skate", {
      ...hockey,
      top: "#26302d",
      stripe: K.gold,
      no: "18",
      hat: "helmet",
      hatc: "#26302d",
      prop: (j) => stick(j),
    });
    fig(266, 234, 90, "skate", {
      ...hockey,
      dir: -1,
      top: K.paper,
      leg: K.stamp2,
      stripe: K.stamp,
      no: "4",
      hat: "helmet",
      hatc: K.paper,
      prop: (j) => stick(j),
    });
    oval(221, 240, 4, 1.8, INK);
    goal(20, 220);
    goal(420, 220, -1);
    fig(350, 216, 70, "stand", { skates: 1, top: "#e8e8e0", stripe: INK, arm: 1 });
  },
  6() {
    // velvet and static
    rect(0, 0, 440, 250, "#1a0d18");
    for (let i = 0; i < 30; i++) {
      const x = i * 15;
      rect(x, 0, 15, 210, lin(x, 0, x + 15, 0, "#3d0f1f", "#8b2440", "#3d0f1f"));
    }
    const o = R;
    seed(6);
    for (const [x, y, s] of [
      [26, 120, 56],
      [86, 126, 48],
      [34, 62, 50],
      [90, 76, 44],
      [310, 122, 52],
      [366, 116, 58],
      [322, 68, 46],
      [374, 58, 50],
    ]) {
      sh(rnd(x, y, s, s * 0.8, 5), "#2b2320", 1.4);
      clip(rnd(x + 5, y + 5, s - 18, s * 0.8 - 10, 6), () => {
        rect(x, y, s, s, "#9fc7bd");
        for (let i = 0; i < 150; i++) rect(x + rr(0, s), y + rr(0, s), rr(1, 5), 1.3, pick(["#0d1613", "#f3efe6", "#5d8f86"]));
      });
      disc(x + s - 7, y + 12, 2.4, K.gold, 0.6);
      disc(x + s - 7, y + 20, 2.4, K.gold, 0.6);
      glow(x + s * 0.4, y + s * 0.4, s * 0.9, "#9fd8cb", 0.32);
    }
    setRandom(o);
    ink("M158 40Q220 8 282 40Q300 78 220 92Q140 78 158 40Z", 6, "#ff6b7d");
    ink("M158 40Q220 8 282 40Q300 78 220 92Q140 78 158 40Z", 2.4, "#ffe3dc");
    glow(220, 54, 120, "#ff6b7d", 0.6);
    text("VS", 220, 64, 30, "#ffe3dc");
    floor("#3a1a20");
    box(146, 176, 62, 10, "#141b1a", 1.2);
    for (let i = 0; i < 14; i++) rect(149 + i * 4, 178, 3, 6, K.paper);
    line(154, 186, 146, 214, 2.4);
    line(200, 186, 208, 214, 2.4);
    fig(176, 218, 84, "play", { top: "#26302d", do: "long", hair: "#b98a4d" });
    fig(232, 232, 92, "play", { top: K.gold, leg: "#26302d", do: "long", hair: "#1d1410", prop: guitar(K.stamp) });
    fig(300, 226, 88, "play", { dir: -1, top: K.teal, leg: "#26302d", hair: "#7a3420", specs: 1, prop: guitar(K.navy) });
    line(254, 232, 254, 160, 1.8);
    disc(253, 158, 3.6, "#444", 1);
    beam(120, 230, "#ff8fa0", 0.45);
    beam(330, 220, "#9fd8cb", 0.4);
  },
  8() {
    // the clockmaker's daughter
    rect(0, 0, 440, 250, lin(0, 0, 0, 220, "#1d2c2c", "#4b4a34", "#b07a3c"));
    gear(76, 70, 66, 18, "#7a5a30", 0.1);
    gear(178, 30, 42, 12, "#a5743a", 0.3);
    gear(384, 64, 74, 20, "#6b4d28", 0.2);
    gear(300, 20, 36, 11, "#c79a4b", 0.1);
    gear(20, 170, 46, 14, "#a5743a", 0.2);
    gear(424, 180, 52, 15, "#8a6429", 0.1);
    disc(240, 108, 72, K.wood2, 2);
    disc(240, 108, 66, lin(180, 50, 300, 170, "#fff6da", "#e2c386"), 1.4);
    ["XII", "III", "VI", "IX"].forEach((s, i) => text(s, 240 + [0, 50, 0, -50][i], 108 + [-44, 5, 56, 5][i], 15, K.wood2));
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU;
      line(
        240 + Math.cos(a) * 62,
        108 + Math.sin(a) * 62,
        240 + Math.cos(a) * (i % 5 ? 59 : 55),
        108 + Math.sin(a) * (i % 5 ? 59 : 55),
        i % 5 ? 0.7 : 1.6,
      );
    }
    sh("M237 112L240 60L243 112Z", INK, 1);
    sh("M238 106L282 126L240 112Z", INK, 1);
    disc(240, 108, 5, K.gold, 1);
    glow(240, 108, 130, K.lamp, 0.5);
    floor("#6b4226");
    box(28, 176, 92, 8, K.wood, 1.2);
    line(36, 184, 36, 222, 4);
    line(112, 184, 112, 222, 4);
    for (let i = 0; i < 4; i++) disc(44 + i * 20, 170, 6, [K.gold, K.paper, K.brass, K.sage][i], 1);
    fig(74, 226, 80, "stand", { top: "#5a4630", beard: 1, specs: 1, hair: "#a8a89c", do: "bald" });
    fig(206, 232, 84, "arab", { top: K.stamp, skirt: K.stamp, do: "bun", hair: "#7a3420" });
    fig(326, 232, 90, "dance", { dir: -1, top: K.navy, leg: "#26302d", hat: "top" });
    beam(230, 210, "#ffe9b8", 0.4);
  },
  12() {
    // neon ballet
    rect(0, 0, 440, 250, lin(0, 0, 0, 220, "#0d1a2a", "#1f2f4a", "#43385e"));
    for (const [r, c] of [
      [104, "#ff7a8c"],
      [84, "#ffd98a"],
      [64, "#7fe0cf"],
      [44, "#ff9d6b"],
    ]) {
      g.beginPath();
      g.arc(220, 176, r, Math.PI, 0);
      g.strokeStyle = c;
      g.lineWidth = 5;
      g.stroke();
      g.strokeStyle = "#fffaf0";
      g.lineWidth = 1.6;
      g.stroke();
      glow(220, 176 - r * 0.7, r * 0.8, c, 0.35);
    }
    for (const [x, c] of [
      [40, "#7fe0cf"],
      [66, "#ff7a8c"],
      [374, "#ff7a8c"],
      [400, "#7fe0cf"],
    ]) {
      line(x, 30, x, 200, 5, c);
      line(x, 30, x, 200, 1.7, "#fffaf0");
      glow(x, 110, 60, c, 0.35);
    }
    rect(0, 204, 440, 46, lin(0, 204, 0, 250, "#2c3a5a", "#121b2c"));
    for (const [r, c] of [
      [104, "#ff7a8c"],
      [64, "#7fe0cf"],
    ]) {
      g.beginPath();
      g.ellipse(220, 206, r, r * 0.25, 0, 0, Math.PI);
      g.strokeStyle = col(c, 0.4);
      g.lineWidth = 3;
      g.stroke();
    }
    const b = { leg: "#f0c8a6", shoe: "#ffb3a8", do: "bun" };
    fig(220, 230, 96, "pir", { ...b, top: K.paper, tutu: "#ffffff" });
    fig(128, 232, 86, "arab", { ...b, dir: -1, top: "#ff9db0", tutu: "#ffb8c6", hair: "#7a3420" });
    fig(314, 232, 86, "arab", { ...b, top: "#8fe0d2", tutu: "#bff0e6", hair: "#b98a4d" });
    fig(66, 224, 74, "pir", { ...b, top: "#ffd98a", tutu: "#ffe9b8" });
    fig(376, 224, 74, "pir", { ...b, top: "#ffd98a", tutu: "#ffe9b8", skin: "#8d5a3c", leg: "#8d5a3c" });
    beam(220, 220, "#ffffff", 0.4, 44);
  },
  7() {
    // orchestra of lights
    rect(0, 0, 440, 250, lin(0, 0, 0, 220, "#10201f", "#234a45", "#4b6b4a"));
    for (let i = 0; i < 9; i++) beam(20 + i * 50, 220 + (i - 4) * 62, ["#ffd98a", "#fff1cf", "#f0a070"][i % 3], 0.3, 26);
    for (let i = 0; i < 64; i++) {
      const x = (i * 67) % 440,
        y = 8 + ((i * 29) % 88);
      line(x, 0, x, y, 0.6, "rgba(240,205,126,.6)");
      disc(x, y, 2.6, "#fff6da", 0.5);
      glow(x, y, 13, K.lamp, 0.7);
    }
    const o = R;
    seed(9);
    for (let r = 0; r < 4; r++) {
      const y = 172 + r * 15,
        n = 13 - r * 2,
        w = 330 - r * 46;
      for (let i = 0; i < n; i++) {
        const x = 220 - w / 2 + (i * w) / (n - 1);
        if (r === 3 && Math.abs(x - 220) < 40) continue;
        person(x, y + 30, 50 + r * 4, {
          coat: "#1a211f",
          tie: K.paper,
          kind: i % 3 === 1 ? "gown" : "coat",
          do: i % 3 === 1 ? "bun" : 0,
          arm: "hold",
          dir: x < 220 ? 1 : -1,
          hair: pick(["#2b1c14", "#6b4426", "#b98a4d", "#8d8d86", "#7a3420"]),
        });
        if ((i + r) % 2) {
          sh(`M${x + 4} ${y + 2}q-7 -5 -3 -10q-1 -7 4 -7q5 0 4 7q4 5 -3 10Z`, "#b5652c", 0.8);
          line(x - 6, y + 4, x + 16, y - 10, 1, K.paper);
        } else if (r < 2) {
          ink(`M${x + 6} ${y - 6}l13 -12`, 3.4, K.gold);
          disc(x + 20, y - 19, 4.4, K.gold, 0.8);
        }
      }
    }
    setRandom(o);
    floorEdge();
    box(196, 224, 48, 14, K.wine, 1.2);
    fig(220, 226, 82, "cond", {
      top: "#141b1a",
      hair: "#a8a89c",
      prop: (j) => line(j.h2[0], j.h2[1], j.h2[0] + 17, j.h2[1] - 13, 1.6, K.paper),
    });
    beam(220, 220, "#fff1cf", 0.5, 40);
  },
  9() {
    // basket finals
    rect(0, 0, 440, 250, lin(0, 0, 0, 160, "#22302f", "#5b4a33"));
    crowd(74, 34, 1);
    crowd(104, 32, 2);
    crowd(132, 30, 3);
    rect(0, 60, 440, 110, "rgba(10,18,16,.22)");
    box(158, 10, 124, 46, "#141b1a", 1.5);
    text("BRNO", 190, 28, 11, K.gold);
    text("HOST", 250, 28, 11, K.gold);
    text("78:77", 220, 49, 19, "#ff8a5c");
    glow(220, 34, 70, "#ff8a5c", 0.35);
    box(0, 166, 440, 18, K.forest, 1);
    for (let i = 0; i < 6; i++) text("PERFORA", 38 + i * 74, 179, 9, K.cream);
    rect(0, 184, 440, 66, lin(0, 184, 0, 250, "#d99a55", "#a8672f"));
    for (let i = 0; i < 9; i++) line(0, 186 + i * 8, 440, 186 + i * 8, 0.6, "rgba(80,40,10,.45)");
    oval(220, 216, 60, 13, 0, 2, K.paper);
    line(220, 184, 220, 250, 2, K.paper);
    for (const [x, d] of [
      [24, 1],
      [416, -1],
    ])
      at(
        x,
        232,
        1,
        () => {
          line(0, 0, 0, -128, 7);
          line(0, 0, 0, -128, 4.6, "#6b7a78");
          line(0, -122, 22, -128, 4, "#6b7a78");
          box(20, -158, 6, 46, K.paper, 1.3);
          ink("M26 -122h22", 3.4, K.stamp);
          for (let i = 0; i < 5; i++) line(27 + i * 5, -121, 31 + i * 3.2, -102, 0.8, "#fff");
        },
        d,
      );
    fig(94, 214, 88, "jump", { top: K.stamp, leg: K.stamp2, no: "11", skin: "#8d5a3c", shoe: K.paper });
    disc(110, 111, 8, "#d97a35", 1.2);
    ink("M102 111h16M110 103q-5 8 0 16", 0.8);
    fig(150, 234, 84, "cheer", { dir: -1, top: K.paper, leg: K.navy, no: "5", shoe: K.stamp });
    fig(262, 236, 84, "dance", { top: K.stamp, leg: K.stamp2, no: "23" });
    fig(330, 232, 80, "stand", { dir: -1, top: K.paper, leg: K.navy, no: "8", skin: "#c98f68" });
    beam(80, 110, "#fff1cf", 0.34);
    beam(360, 290, "#fff1cf", 0.34);
  },
  1() {
    // northbound echoes
    rect(0, 0, 440, 250, lin(0, 0, 0, 200, "#0b1a28", "#1f4a50", "#b98a5c"));
    for (let i = 0; i < 70; i++) disc((i * 61) % 440, (i * 23) % 110, 0.9, "rgba(255,250,225,.85)");
    for (const [c, y, a] of [
      ["#7fe0b5", 46, 0.5],
      ["#a8f0c8", 62, 0.4],
      ["#7fc7e0", 34, 0.36],
    ]) {
      g.save();
      g.globalCompositeOperation = "screen";
      for (let i = 0; i < 88; i++) {
        const x = i * 5,
          Y = y + Math.sin(i * 0.12 + y) * 20;
        rect(x, Y - 34, 5.5, 66, lin(0, Y - 34, 0, Y + 32, col(c, 0), col(c, a), col(c, 0)));
      }
      g.restore();
    }
    for (const [c, b, s] of [
      ["#3d5f62", 150, 1],
      ["#23403f", 176, 2],
    ]) {
      let d = "M0 250V" + b,
        o = [];
      for (let i = 0; i < 9; i++) {
        const X = i * 55 + 20,
          Y = b - 46 - ((i * 37 * s) % 38);
        d += `L${X} ${Y}L${X + 30} ${b - 12}`;
        o.push([X, Y]);
      }
      sh(d + "V250H0Z", c, 1.2);
      for (const [X, Y] of o) fill(`M${X} ${Y}l-10 18l6 -4l5 8l5 -9l6 5Z`, "rgba(250,245,225,.85)");
    }
    const o = R;
    seed(2);
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < 10 - r; i++)
        person(130 + i * 20 + r * 10, 204 + r * 8, 56, {
          kind: "gown",
          coat: r ? "#dfe5d2" : "#a9bfa4",
          do: pick(["bun", "long"]),
          hair: pick(["#b98a4d", "#6b4426", "#2b1c14", "#7a3420"]),
          arm: "hold",
        });
    setRandom(o);
    floor("#5d4a33", 208);
    for (const x of [34, 406]) {
      for (let i = 0; i < 3; i++) {
        box(x - 22, 136 + i * 30, 44, 28, "#1a211f", 1.2);
        disc(x - 9, 150 + i * 30, 8, "#4b5752", 1);
        disc(x + 10, 150 + i * 30, 8, "#4b5752", 1);
      }
    }
    fig(112, 234, 86, "play", { top: "#4b5752", leg: "#26302d", beard: 1, hair: "#b98a4d", prop: guitar(K.wood) });
    fig(220, 238, 92, "cheer", { top: K.paper, leg: "#26302d", do: "long", hair: "#e0c080" });
    fig(322, 234, 86, "play", { dir: -1, top: K.navy, leg: "#26302d", hair: "#7a3420", beard: 1, prop: guitar(K.brass) });
    beam(90, 130, "#a8f0c8", 0.36);
    beam(350, 310, "#a8f0c8", 0.36);
    beam(220, 220, "#fff1cf", 0.4, 36);
  },
  5() {
    // midsummer
    rect(0, 0, 440, 250, lin(0, 0, 0, 190, "#d2694a", "#f0a868", "#f8d99a"));
    disc(300, 112, 44, rad(300, 112, 46, "#fff8dc", "#ffdf8a"), 1, "rgba(120,50,20,.6)");
    glow(300, 112, 130, "#fff1cf", 0.7);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU;
      line(
        300 + Math.cos(a) * 52,
        112 + Math.sin(a) * 52,
        300 + Math.cos(a) * (i % 2 ? 64 : 74),
        112 + Math.sin(a) * (i % 2 ? 64 : 74),
        2,
        "rgba(255,241,207,.85)",
      );
    }
    sh("M0 176Q100 140 210 168Q320 142 440 172V250H0Z", "#5b7a45", 1.2);
    sh("M0 196Q140 176 440 194V250H0Z", "#456b3c", 1.2);
    for (let i = 0; i < 120; i++) ink(`M${(i * 47) % 440} ${204 + ((i * 17) % 44)}q2 -7 5 -8`, 1, pick(["#2f5232", "#6f9450", "#8fae5c"]));
    for (const [x, y, s, c] of [
      [60, 190, 1.2, K.stamp],
      [150, 184, 0.8, K.teal],
      [390, 190, 1.15, K.brass],
    ])
      at(x, y, s, () => {
        sh("M-44 0Q-30 -26 0 -58Q30 -26 44 0Z", c, 1.3);
        for (const k of [-1, 1]) sh(`M${k * 30} 0Q${k * 18} -26 0 -58Q${k * 6} -26 ${k * 13} 0Z`, K.paper, 1);
        sh("M-9 0L0 -28L9 0Z", "#3a1a14", 1);
        line(0, -58, 0, -74, 1.6);
        sh("M0 -74l16 5l-16 5Z", K.gold, 0.9);
      });
    for (const y of [20, 42]) {
      ink(`M0 ${y}Q110 ${y + 34} 220 ${y + 4}T440 ${y}`, 1.3);
      for (let i = 0; i < 20; i++) {
        const t = ((i % 10) + 0.5) / 10,
          h = i > 9 ? -1 : 1,
          X = (i > 9 ? 220 : 0) + t * 220,
          Y =
            y +
            (i > 9 ? 4 * (1 - t) : 4 * t) +
            Math.sin(t * Math.PI) * 15 * (h > 0 ? 1 : 0.0) +
            (h < 0 ? -Math.sin(t * Math.PI) * 15 + 8 : 0);
        sh(`M${X - 6} ${Y}h12l-6 13Z`, [K.stamp, K.paper, K.teal, K.gold][i % 4], 0.8);
      }
    }
    for (const [a, b] of [
      [206, 236],
      [236, 236],
    ])
      line(a, b, a === 206 ? 238 : 204, b - 8, 5, K.wood2);
    sh("M206 230Q198 206 214 196Q214 180 224 170Q228 188 236 194Q246 208 238 230Z", "#f08a3c", 1.1);
    fill("M213 230Q210 212 220 200Q226 208 230 214Q234 222 230 230Z", "#ffe9a8");
    glow(222, 206, 90, "#ffb45a", 0.7);
    fig(136, 238, 82, "dance", { top: K.paper, skirt: K.teal, do: "long", hair: "#b98a4d", hat: "wreath" });
    fig(178, 242, 80, "cheer", { top: K.stamp, leg: "#4a5a6b", hair: "#3a2417" });
    fig(272, 242, 82, "dance", { dir: -1, top: K.gold, skirt: K.stamp, do: "long", hair: "#7a3420", hat: "wreath" });
    fig(324, 238, 84, "play", { dir: -1, top: K.forest, hat: "fedora", hatc: "#8a6429", beard: 1, prop: guitar("#c98742") });
  },
  11() {
    // folk by the furnaces
    rect(0, 0, 440, 250, lin(0, 0, 0, 190, "#2a4a5a", "#8b8f78", "#eab27a"));
    cloud(110, 58, 200, 36, 8);
    const c = "#6b3a28";
    for (const [x, h] of [
      [250, 128],
      [300, 146],
      [350, 118],
    ]) {
      sh(`M${x - 16} 186L${x - 11} ${186 - h}H${x + 11}L${x + 16} 186Z`, lin(x - 16, 0, x + 16, 0, lt(c, 0.2), c, dk(c, 0.4)), 1.3);
      for (let i = 1; i < 6; i++) line(x - 15, 186 - (h * i) / 6, x + 15, 186 - (h * i) / 6, 1);
      sh(`M${x - 14} ${186 - h}Q${x} ${168 - h} ${x + 14} ${186 - h}Z`, "#4b5752", 1);
    }
    ink("M250 74Q276 40 300 48Q330 52 350 80M222 186L300 60M396 186L318 70", 5);
    ink("M250 74Q276 40 300 48Q330 52 350 80M222 186L300 60M396 186L318 70", 3, "#8d5a42");
    for (let i = 0; i < 9; i++) line(222 + i * 8.7, 186 - i * 14, 232 + i * 8.7, 186 - i * 14, 1.4);
    box(196, 150, 220, 38, "#4a3029", 1.3);
    for (let i = 0; i < 13; i++) rect(203 + i * 16.4, 158, 9, 13, i % 3 ? "#ffc875" : "#241813");
    for (const x of [30, 64]) {
      box(x, 96, 14, 92, "#8d5a42", 1.1);
      for (let k = 0; k < 5; k++) disc(x + 8 + k * 7, 88 - k * 11, 5 + k * 2.4, "rgba(240,220,190,.3)");
    }
    rect(0, 186, 440, 22, lin(0, 186, 0, 208, "#5d8f94", "#2c5358"));
    for (let i = 0; i < 24; i++)
      line((i * 43) % 430, 189 + (i % 4) * 5, ((i * 43) % 430) + 18, 189 + (i % 4) * 5, 1, "rgba(255,220,160,.6)");
    sh("M0 206Q220 198 440 206V250H0Z", "#4c7040", 1.2);
    for (let i = 0; i < 90; i++) ink(`M${(i * 53) % 440} ${212 + ((i * 13) % 36)}q2 -6 5 -7`, 1, i % 3 ? "#2f5232" : "#8fae5c");
    const f = { do: "long", hat: "wreath" };
    fig(110, 238, 84, "dance", { ...f, top: K.paper, skirt: K.stamp, hair: "#b98a4d" });
    fig(160, 240, 88, "dance", { dir: -1, top: K.paper, leg: K.navy, hat: "fedora", hatc: K.forest, tache: 1 });
    fig(216, 240, 84, "dance", { ...f, top: K.paper, skirt: K.forest, hair: "#3a2417" });
    fig(300, 240, 88, "play", {
      top: K.wine,
      leg: "#26302d",
      beard: 1,
      hair: "#8d8d86",
      prop: () => {
        sh("M14 -74q-8 -6 -2 -12q8 -4 12 2q8 0 10 8q-2 8 -10 4q-6 4 -10 -2Z", "#b5652c", 1.1);
        line(4, -64, 36, -94, 1.4, K.paper);
      },
    });
    fig(360, 240, 86, "play", {
      dir: -1,
      top: K.brass2,
      leg: "#26302d",
      hat: "cap",
      prop: () => {
        for (let i = 0; i < 7; i++) box(-14 + i * 5, -70 + Math.abs(i - 3), 5, 24, i % 2 ? K.stamp : K.paper, 0.8);
        box(-20, -71, 8, 26, K.wine, 1);
        box(20, -71, 8, 26, K.wine, 1);
      },
    });
    for (const x of [24, 410]) {
      at(x, 238, 0.9, () => {
        oval(0, -14, 15, 17, K.wood, 1.3);
        line(-14, -20, 14, -20, 2, K.brass);
        line(-14, -8, 14, -8, 2, K.brass);
      });
    }
  },
};
function guitar(c) {
  return () => {
    sh("M-9 -44Q-15 -56 -4 -59Q3 -60 6 -56Q12 -60 14 -52Q14 -44 6 -46Q0 -38 -9 -44Z", c, 1.2);
    line(8, -53, 34, -68, 4);
    line(8, -53, 34, -68, 2.4, K.wood2);
    disc(1, -50, 2.6, INK);
    sh("M33 -72l7 -2l1 7l-7 2Z", K.wood2, 0.8);
  };
}
function floorEdge() {
  rect(0, 232, 440, 18, lin(0, 232, 0, 250, "#6b4226", "#2f1d12"));
}

export { floor, beam, hockey, stick, goal, crowd, SETS, guitar, floorEdge };
