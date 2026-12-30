/**
 * Draws the pictures of the ideas as pixel art, after the real apps.
 * Run `node scripts/idea-pictures.mjs` after a change; it writes the PNG files
 * next to the content.
 */
import sharp from "sharp";

/** Art pixels. A card is 462px wide, so one art pixel is 2 CSS pixels there. */
const WIDTH = 231;
const HEIGHT = 144;
/** Sharp also on screens with two device pixels for each CSS pixel. */
const SCALE = 4;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dither = (v, x, y) => v > (BAYER[(x & 3) + (y & 3) * 4] + 0.5) / 16;

const rgb = (hex) =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => {
  const to = rgb(b);
  const channels = rgb(a).map((v, i) => Math.round(v + (to[i] - v) * t));
  return `#${channels.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};

/** Letters as rows of bits: 3×5 and 5×7 art pixels. */
const SMALL = {
  A: "010101111101101",
  B: "110101110101110",
  D: "110101101101110",
  E: "111100110100111",
  G: "011100101101011",
  I: "111010010010111",
  L: "100100100100111",
  N: "110101101101101",
  O: "010101101101010",
  P: "110101110100100",
  R: "110101110101101",
  S: "011100010001110",
  T: "111010010010010",
  U: "101101101101111",
  Y: "101101010010010",
  0: "111101101101111",
  1: "010110010010111",
  2: "110001010100111",
  3: "110001010001110",
  4: "101101111001001",
  5: "111100110001110",
  6: "011100111101111",
  7: "111001010010010",
  8: "111101111101111",
  9: "111101111001110",
  "+": "000010111010000",
  ",": "000000000010100",
};
const LARGE = {
  C: "01110100011000010000100001000101110",
  E: "11111100001000011110100001000011111",
  F: "11111100001000011110100001000010000",
  I: "11111001000010000100001000010011111",
  L: "10000100001000010000100001000011111",
  O: "01110100011000110001100011000101110",
  P: "11110100011000111110100001000010000",
  R: "11110100011000111110101001001010001",
  S: "01111100001000001110000010000111110",
  0: "01110100011000110001100011000101110",
  1: "00100011000010000100001000010001110",
  2: "01110100010000100110010001000011111",
  3: "11110000010000101110000010000111110",
  5: "11111100001111000001000011000101110",
  6: "01110100001000011110100011000101110",
  7: "11111000010001000100001000010000100",
  9: "01110100011000101111000010000101110",
};

function picture() {
  const data = Buffer.alloc(WIDTH * HEIGHT * 3);
  const pen = (color, x, y, w = 1, h = 1) => {
    const value = rgb(color);
    for (let b = Math.round(y); b < Math.round(y) + h; b++) {
      for (let a = Math.round(x); a < Math.round(x) + w; a++) {
        if (a < 0 || b < 0 || a >= WIDTH || b >= HEIGHT) continue;
        data.set(value, (b * WIDTH + a) * 3);
      }
    }
  };
  const glyphs = (font, columns, weight) => (color, text, x, y) => {
    [...text].forEach((char, i) => {
      [...(font[char] ?? "")].forEach((bit, n) => {
        const left = x + i * (columns + weight) + (n % columns);
        if (bit === "1") pen(color, left, y + Math.floor(n / columns), weight);
      });
    });
  };
  return {
    pen,
    small: glyphs(SMALL, 3, 1),
    /** Two pixels thick, like the heavy typeface of the score. */
    large: glyphs(LARGE, 5, 2),
    save: (name) =>
      sharp(data, { raw: { width: WIDTH, height: HEIGHT, channels: 3 } })
        .resize(WIDTH * SCALE, HEIGHT * SCALE, { kernel: "nearest" })
        .png({ palette: true })
        .toFile(`src/content/ideas/${name}.png`),
  };
}

function flip7() {
  const { pen, small, large, save } = picture();
  const INK = "#0c2529";
  const HEADER = 31;

  for (let y = 0; y < HEADER; y++) {
    for (let x = 0; x < WIDTH; x++) {
      pen(dither((y / HEADER) * 0.6, x, y) ? "#093e46" : "#0b4a52", x, y);
    }
  }
  large("#ffffff", "FLIP 7 SCORE", 15, 8);
  small("#b9d6d9", "ROUND 3, PLAYER 3 DEALS", 15, 19);

  // Seven cards around one point below the header
  for (let i = 0; i < 7; i++) {
    const angle = ((i - 3) * 11 * Math.PI) / 180;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const red = i === 6;
    for (let y = 0; y < HEADER; y++) {
      for (let x = 160; x < WIDTH; x++) {
        const [dx, dy] = [x - 197, y - 38];
        const across = Math.abs(dx * cos + dy * sin);
        const up = dx * sin - dy * cos;
        if (across > 7.5 || up < 12 || up > 33) continue;
        const edge = across > 6.5 || up < 13 || up > 32;
        pen(edge ? "#07363d" : red ? "#ff5a3c" : "#ffffff", x, y);
      }
    }
    const [across, up] = red ? [0, 25] : [-3.5, 27];
    const x = 197 + across * cos + up * sin - 1;
    const y = 38 + across * sin - up * cos - 2;
    small(INK, String(i + 1), Math.round(x), Math.round(y));
  }

  const players = [
    ["#ffd23f", "131", "38"],
    ["#ff8f78", "73", "45"],
    ["#6fd9b8", "60", "27"],
    ["#ffa6cf", "59", null],
    ["#94c5ff", "96", "31"],
  ];
  players.forEach(([color, score, points], i) => {
    const top = Math.round(HEADER + (i * (HEIGHT - HEADER)) / 5);
    const bottom = Math.round(HEADER + ((i + 1) * (HEIGHT - HEADER)) / 5);
    const pale = mix(color, "#ffffff", 0.58);
    const filled = (Number(score) / 200) * WIDTH;
    for (let y = top; y < bottom; y++) {
      for (let x = 0; x < WIDTH; x++) {
        // The end of the bar dissolves over a few pixels.
        pen(dither((filled - x) / 8 + 0.5, x, y) ? color : pale, x, y);
      }
    }
    pen(mix(color, "#ffffff", 0.4), 0, top, Math.round(filled) - 4);
    pen(mix(color, INK, 0.22), 0, bottom - 1, Math.round(filled) - 4);

    small(INK, `PLAYER ${i + 1}`, 15, top + 5);
    const left = `${200 - Number(score)} TO GO${i ? "" : ", LEADING"}`;
    small(mix(color, INK, 0.62), left, 15, top + 13);

    const label = points ? `+${points}` : "BUST";
    const width = label.length * 4 + 5;
    const x = 187 - width;
    pen(points ? "#ffffff" : INK, x, top + 6, width, 11);
    small(points ? INK : "#ffffff", label, x + 3, top + 9);
    large(INK, score, 217 - score.length * 7, top + 8);
  });
  return save("flip7");
}

/** Colour of a family; its groups: length of the name, then of each shade. */
const FAMILIES = [
  [
    "#ffc62e",
    "7 9 7, 7 9 8 5, 10 14 11, 5 13 10 13, 8 11 9 12, 4 8 11 12, 8 7 12 13",
  ],
  ["#ff9d78", "6 8 8 12 13, 7 10 17 12, 8 12 9 13, 13 15 14 10, 10 13 7 6"],
  ["#45c9c1", "7 11 17 10, 9 17 12 7, 9 10 10 16, 13 10 14 16, 10 3 14 7"],
  [
    "#ab93f5",
    "5 4 6 13, 7 12 11 19, 13 15 15 7, 8 17 11 16, 13 15 14 20, 6 10 15 16",
  ],
  ["#79b0f2", "6 14 5 6, 11 15 11 10, 13 13 5 9, 6 4 6 10, 8 13 8 13 7"],
  ["#ee93c8", "4 9 17 9, 4 5 13 14, 8 10 13 6, 8 13 14 19"],
  ["#a5cb55", "11 9 9 13, 9 9 12 9, 9 10 10 17"],
  [
    "#ff7364",
    "11 6 10 17, 4 6 9 11, 6 15 21 11, 12 19 9 13, 13 8 7 10, 14 11 10 10, 11 7 13 13",
  ],
  ["#b9bcc6", "5 11 6, 9 10 12 9, 6 13 8 11, 6 15 15 10"],
];

function emotionWheel() {
  const { pen, save } = picture();
  const DARK = "#16141b";
  const [CX, CY] = [115, 116];
  /** Edges of the rings: hub, families, groups, shades. */
  const [HUB, FAMILY, GROUP, SHADE] = [18, 42, 72, 112];
  const TURN = Math.PI * 2;

  /** Every field of the wheel: colour, angles, ring and length of its name. */
  const fields = [];
  const groupsOf = (text) =>
    text.split(", ").map((group) => group.split(" ").map(Number));
  const total = FAMILIES.flatMap(([, text]) => groupsOf(text)).reduce(
    (sum, group) => sum + group.length - 1,
    0
  );
  let at = 0;
  for (const [color, text] of FAMILIES) {
    const start = at;
    const groups = groupsOf(text);
    for (const [name, ...shades] of groups) {
      const from = at;
      for (const shade of shades) {
        fields.push({
          color: mix(color, "#ffffff", 0.52),
          from: at,
          to: at + 1,
          ring: 2,
          name: shade,
        });
        at++;
      }
      fields.push({
        color: mix(color, "#ffffff", 0.24),
        from,
        to: at,
        ring: 1,
        name,
      });
    }
    fields.push({ color, from: start, to: at, ring: 0, name: 8 });
  }

  const RINGS = [
    [HUB, FAMILY],
    [FAMILY, GROUP],
    [GROUP, SHADE],
  ];
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const [dx, dy] = [x - CX, y - CY];
      const radius = Math.hypot(dx, dy);
      if (radius > SHADE - 0.4) {
        pen(DARK, x, y);
        continue;
      }
      if (radius < HUB) {
        const shadow = dither((dx + dy) / 40, x, y);
        pen(radius > HUB - 1.5 ? DARK : shadow ? "#d9d5e2" : "#f4f1f7", x, y);
        continue;
      }
      const ring = radius < FAMILY ? 0 : radius < GROUP ? 1 : 2;
      const turn = ((Math.atan2(dx, -dy) + TURN) % TURN) / TURN;
      const field = fields.find(
        (f) => f.ring === ring && turn * total >= f.from && turn * total < f.to
      );
      const [inner, outer] = RINGS[ring];
      // Distance to the next line, in art pixels
      const side = (turn * total - field.from) * (TURN / total) * radius;
      if (side < 1 || radius - inner < 1) {
        pen(mix(field.color, DARK, ring === 2 ? 0.26 : 0.9), x, y);
        continue;
      }
      // Light falls from the upper left; the inner edge of a ring is darker.
      const depth = 1 - (radius - inner) / (outer - inner);
      const shaded = dither(depth * 0.55 + (dx + dy) / 700 - 0.08, x, y);
      pen(shaded ? mix(field.color, DARK, 0.13) : field.color, x, y);
    }
  }

  // The names, too small to read: strokes along the radius with gaps
  for (const { color, from, to, ring, name } of fields) {
    const [inner, outer] = RINGS[ring];
    const angle = ((from + to) / 2 / total) * TURN;
    const thickness = ring === 2 ? 1 : 3;
    const length = Math.min(name * (ring === 2 ? 1.9 : 2.1), outer - inner - 7);
    const middle = (inner + outer) / 2 + (ring === 2 ? 3 : 0.5);
    const ink = mix(color, DARK, ring === 2 ? 0.62 : 0.85);
    for (let i = 0; i < length; i++) {
      // Gaps between words, and in the large names between letters
      if (ring === 2 ? i % 6 === 5 : i % 3 === 2) continue;
      const radius = middle - length / 2 + i;
      const only = [0, 2, 1, 1, 0, 2, 0][(from + Math.floor(i / 3)) % 7];
      for (let j = 0; j < thickness; j++) {
        // The second column of a letter has one pixel, not always the same.
        if (ring < 2 && i % 3 === 1 && j !== only) continue;
        const offset = j - (thickness - 1) / 2;
        const x = CX + Math.sin(angle) * radius + Math.cos(angle) * offset;
        const y = CY - Math.cos(angle) * radius + Math.sin(angle) * offset;
        pen(ink, x, y);
      }
    }
  }
  // "Я…", the start of "я чувствую"; the whole phrase does not fit
  ["011", "101", "011", "101", "101"].forEach((row, y) => {
    [...row].forEach((bit, x) => {
      if (bit === "1") pen(DARK, CX - 3 + x * 2, CY - 8 + y * 2, 2, 2);
    });
  });
  for (const x of [-5, -1, 3]) pen(DARK, CX + x, CY + 6, 2, 2);
  return save("emotion-wheel");
}

await Promise.all([flip7(), emotionWheel()]);
