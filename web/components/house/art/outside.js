import { fill, lin, rect, rng } from "./kit";
// Behind the house there is only the evening sky and mountains. It is simple enough to be drawn anew each time.
const LEFT = -2600,
  RIGHT = 4600,
  GROUND = 1060;

// One row of mountains: `high` is its top, `tall` how far it goes down from there
function ridge(high, tall, step, pattern) {
  const random = rng(pattern);
  const row = new Path2D();
  const snow = new Path2D();
  row.moveTo(LEFT, 1200);
  let x = LEFT,
    peak = true;
  while (x < RIGHT) {
    const y = peak ? high + random() * tall * 0.45 : high + tall * (0.7 + random() * 0.3);
    row.lineTo(x, y);
    if (peak) {
      const h = tall * 0.2;
      snow.moveTo(x, y);
      snow.lineTo(x - h * 0.9, y + h);
      snow.lineTo(x - h * 0.3, y + h * 0.75);
      snow.lineTo(x + h * 0.1, y + h * 1.15);
      snow.lineTo(x + h * 0.9, y + h);
      snow.closePath();
    }
    x += step * (0.7 + random() * 0.6);
    peak = !peak;
  }
  row.lineTo(RIGHT, 1200);
  row.closePath();
  return { row, snow };
}

let rows;
function outside() {
  rows ??= [ridge(430, 260, 190, 5), ridge(610, 210, 150, 6), ridge(810, 150, 210, 8)];
  rect(LEFT, -1400, RIGHT - LEFT, 3000, lin(0, -420, 0, 900, [0, "#0a1b22"], [0.4, "#15383f"], [0.72, "#3f6a60"], [1, "#b98f63"]));
  fill(rows[0].row, "#6f8a7c");
  fill(rows[0].snow, "#e6e0c8");
  fill(rows[1].row, "#48675b");
  fill(rows[2].row, "#263f37");
}

// The pavement, and the earth around the machine room
function ground() {
  rect(LEFT, GROUND, RIGHT - LEFT, 14, "#8d846c");
  rect(LEFT, GROUND + 14, RIGHT - LEFT, 330, "#2a1d16");
  rect(LEFT, GROUND + 338, RIGHT - LEFT, 1000, "#15110f");
}

export { outside, ground };
