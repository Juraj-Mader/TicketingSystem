import { CONFIG, type Ticket } from "@/lib/ticketMotion";

// Draws the falling tickets on a canvas. The designs copy Ticket3D (its measures are in em, 1/18 of the width).

type Color = "surface" | "sage" | "forest" | "stamp" | "paper" | "ink" | "muted";
interface Face {
  face: Color;
  band: Color;
  title: Color;
  text: Color;
  small: Color;
  bar: Color;
}

const faces = {
  surface: { face: "surface", band: "stamp", title: "forest", text: "ink", small: "muted", bar: "ink" },
  paper: { face: "paper", band: "forest", title: "forest", text: "ink", small: "muted", bar: "ink" },
  sage: { face: "sage", band: "forest", title: "forest", text: "ink", small: "muted", bar: "forest" },
  forest: { face: "forest", band: "stamp", title: "surface", text: "sage", small: "sage", bar: "surface" },
  stamp: { face: "stamp", band: "forest", title: "surface", text: "surface", small: "surface", bar: "surface" },
} satisfies Record<string, Face>;

interface Design {
  variant: keyof typeof faces;
  kicker: string;
  // One entry per line
  title: string[];
  meta: [label: string, value: string][];
  code: string;
}

const designs: Design[] = [
  { variant: "surface", kicker: "Admit one · Row 14", title: ["Northbound", "Echoes"], meta: [["DATE", "12.06."], ["SEAT", "27"]], code: "PF-0001" },
  { variant: "sage", kicker: "Standing · Zone C", title: ["Lucerna Late", "Session"], meta: [["DATE", "06.02."], ["GATE", "A"]], code: "PF-0010" },
  { variant: "forest", kicker: "Press · Pit", title: ["Velvet Static"], meta: [["DATE", "05.03."]], code: "PF-0006" },
  { variant: "stamp", kicker: "Admit one · Row 3", title: ["Steel City", "Derby"], meta: [["DATE", "27.02."], ["SEAT", "8"]], code: "PF-0003" },
  { variant: "paper", kicker: "Balcony · Row 2", title: ["Hrom a ticho"], meta: [["DATE", "14.02."], ["SEAT", "11"]], code: "PF-0004" },
  { variant: "sage", kicker: "Weekend pass", title: ["Riverbank Folk", "Weekend"], meta: [["DATE", "14.08."]], code: "PF-0011" },
  { variant: "surface", kicker: "Stalls · Row 9", title: ["Neon Ballet"], meta: [["DATE", "03.04."], ["SEAT", "16"]], code: "PF-0012" },
  { variant: "forest", kicker: "Floor · Gate B", title: ["Orchestra", "of Lights"], meta: [["DATE", "17.04."], ["GATE", "B"]], code: "PF-0007" },
];

const W = CONFIG.width;
const H = W / CONFIG.aspect;
const EM = W / 18;
// Room around the ticket for its shadow
const PAD = 40;

// The ticket's outline, with the two notches where the stub tears off
function outline(g: CanvasRenderingContext2D) {
  const corner = 0.8 * EM;
  const notch = 0.62 * EM;
  const stub = 0.72 * W;
  g.beginPath();
  g.moveTo(corner, 0);
  g.lineTo(stub - notch, 0);
  g.arc(stub, 0, notch, Math.PI, 0, true);
  g.arcTo(W, 0, W, H, corner);
  g.arcTo(W, H, 0, H, corner);
  g.lineTo(stub + notch, H);
  g.arc(stub, H, notch, 0, Math.PI, true);
  g.arcTo(0, H, 0, 0, corner);
  g.arcTo(0, 0, W, 0, corner);
  g.closePath();
}

function paint(design: Design, density: number): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  sprite.width = Math.ceil((W + 2 * PAD) * density);
  sprite.height = Math.ceil((H + 2 * PAD) * density);
  const g = sprite.getContext("2d");
  if (!g) return sprite;

  const css = getComputedStyle(document.documentElement);
  const color = (name: Color) => css.getPropertyValue(`--color-${name}`);
  const mono = css.getPropertyValue("--font-martian") || "monospace";
  const f = faces[design.variant];
  const write = (text: string, x: number, y: number, size: number, weight: number, fill: Color, spacing = 0) => {
    g.font = `${weight} ${size * EM}px ${mono}`;
    g.letterSpacing = `${spacing * size * EM}px`;
    g.fillStyle = color(fill);
    g.fillText(text, x, y);
  };

  g.scale(density, density);
  g.translate(PAD, PAD);
  outline(g);
  g.save();
  // Shadows ignore the scale, so they are given in real pixels
  g.shadowColor = "rgba(20, 35, 25, 0.26)";
  g.shadowBlur = 28 * density;
  g.shadowOffsetY = 12 * density;
  g.fillStyle = color(f.face);
  g.fill();
  g.restore();
  g.save();
  g.clip();

  g.fillStyle = color(f.band);
  g.fillRect(0, 0, 0.65 * EM, H);

  const left = 1.5 * EM;
  g.fontStretch = "semi-condensed";
  write(design.kicker.toUpperCase(), left, 1.55 * EM, 0.46, 500, f.small, 0.08);
  design.title.forEach((line, i) => write(line, left, (2.75 + i * 1.03) * EM, 0.95, 800, f.title, -0.03));
  design.meta.forEach(([label, value], i) => {
    const x = left + i * 3.1 * EM;
    write(label, x, H - 1.75 * EM, 0.42, 400, f.small, 0.12);
    write(value, x, H - 1.1 * EM, 0.52, 600, f.text);
  });

  // Tear line
  g.globalAlpha = 0.22;
  g.strokeStyle = color(f.text);
  g.lineWidth = 2;
  g.setLineDash([4, 4]);
  g.beginPath();
  g.moveTo(0.72 * W, 0.9 * EM);
  g.lineTo(0.72 * W, H - 0.9 * EM);
  g.stroke();

  // Barcode
  const right = W - 0.9 * EM;
  const wide = 0.19 * W;
  g.globalAlpha = 0.8;
  g.fillStyle = color(f.bar);
  for (let x = right - wide; x < right; x += 13) {
    for (const [from, size] of [[0, 2], [4, 1], [8, 3]]) {
      if (x + from < right) g.fillRect(x + from, 1.1 * EM, Math.min(size, right - x - from), 0.72 * (H - 2.2 * EM));
    }
  }
  g.globalAlpha = 1;
  g.textAlign = "center";
  write(design.code, right - wide / 2, H - 1.2 * EM, 0.42, 400, f.small, 0.1);
  g.restore();
  return sprite;
}

// Every design as a ready picture, so drawing a ticket is only copying one
export const paintDesigns = (density: number) => designs.map((design) => paint(design, density));

const RAD = Math.PI / 180;

// Puts one ticket on the canvas, turned and tipped. `top` is where the canvas starts on the page.
export function drawTicket(g: CanvasRenderingContext2D, sprite: HTMLCanvasElement, t: Ticket, top: number, density: number) {
  const size = t.scale * density;
  const cos = Math.cos(t.angle * RAD) * size;
  const sin = Math.sin(t.angle * RAD) * size;
  // Tipping toward and away from the viewer makes it look narrower and lower
  const cosX = Math.cos(t.tipX * RAD);
  const cosY = Math.cos(t.tipY * RAD);
  const skew = Math.sin(t.tipX * RAD) * Math.sin(t.tipY * RAD);
  g.setTransform(cosY * cos, skew * cos + cosX * sin, -cosY * sin, cosX * cos - skew * sin, t.x * density, (t.y - top) * density);
  g.drawImage(sprite, -W / 2 - PAD, -H / 2 - PAD, W + 2 * PAD, H + 2 * PAD);
}
