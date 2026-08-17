import type { Seat } from "./palette";
import type { Spec } from "./instanced";
import type { RoomEnvironment } from "./environment";

/**
 * The Library: deep green walls, wood everywhere, shelves full of books,
 * two long shared tables with banker's lamps, moonlight through tall
 * windows. Same 13 × 10.4 footprint and seat-id contract as the café.
 */

const LIB = {
  night: "#1a1a22",
  floor: "#6e4a30",
  skirt: "#553823",
  wall: "#3f5340",
  wainscot: "#3f2d20",
  wood: "#3f2d20",
  tableTop: "#8a6038",
  chair: "#a1734a",
  rug: "#6e3040",
  brass: "#c9a35f",
  bankerGreen: "#2f6e4f",
  bulb: "#ffe2b0",
  glow: "#ffd9a0",
  moonGlow: "#c3d0ea",
  windowFrame: "#3f2d20",
  plantPot: "#7a4a35",
  leaf: "#5c7a4a",
  leafDark: "#46603a",
  globe: "#5f7d8a",
} as const;

const BOOK_COLORS = [
  "#b66a4a",
  "#6f8a58",
  "#c9903f",
  "#7a6a8a",
  "#5f7d8a",
  "#a85f41",
  "#8a3a26",
];

// Deterministic pseudo-random so the shelves are stable across renders.
function lcg(seed: number) {
  let s = seed;
  return () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
}

export const LIBRARY_SEATS: Seat[] = [
  // Long table A (west): two facing pairs.
  { id: 0, position: [-2.7, 0, -0.75], rotationY: 0 },
  { id: 1, position: [-1.1, 0, -0.75], rotationY: 0 },
  { id: 2, position: [-2.7, 0, -2.45], rotationY: Math.PI },
  { id: 3, position: [-1.1, 0, -2.45], rotationY: Math.PI },
  // Long table B (east).
  { id: 4, position: [1.7, 0, -0.75], rotationY: 0 },
  { id: 5, position: [3.3, 0, -0.75], rotationY: 0 },
  { id: 6, position: [1.7, 0, -2.45], rotationY: Math.PI },
  { id: 7, position: [3.3, 0, -2.45], rotationY: Math.PI },
  // Two lone study desks up front, for people who need the corner.
  { id: 8, position: [-4.6, 0, 2.2], rotationY: 0.25 },
  { id: 9, position: [4.9, 0, 2.2], rotationY: -0.25 },
];

const boxes: Spec[] = [];
const cylinders: Spec[] = [];
const cones: Spec[] = [];
const blobs: Spec[] = [];

// ── Shell ───────────────────────────────────────────────────────────────────

boxes.push({ p: [0, -0.09, 0], s: [13, 0.18, 10.4], c: LIB.floor });
boxes.push({ p: [0, -0.21, 0], s: [13.3, 0.1, 10.7], c: LIB.skirt });
boxes.push({ p: [0, 2.1, -5.28], s: [13, 4.2, 0.16], c: LIB.wall });
boxes.push({ p: [-6.58, 2.1, 0], s: [0.16, 4.2, 10.4], c: LIB.wall });
boxes.push({ p: [6.58, 2.1, 0], s: [0.16, 4.2, 10.4], c: LIB.wall });
boxes.push({ p: [0, 0.55, -5.19], s: [13, 1.1, 0.06], c: LIB.wainscot });
boxes.push({ p: [-6.49, 0.55, 0], s: [0.06, 1.1, 10.4], c: LIB.wainscot });
boxes.push({ p: [6.49, 0.55, 0], s: [0.06, 1.1, 10.4], c: LIB.wainscot });

const BEAM_Y = 3.78;
boxes.push({ p: [0, BEAM_Y, -0.8], s: [13, 0.16, 0.2], c: LIB.wood });
boxes.push({ p: [0, BEAM_Y, -3.4], s: [13, 0.16, 0.2], c: LIB.wood });

// Rug under the tables.
cylinders.push({ p: [0, 0.012, -1.6], s: [8.4, 0.024, 4.6], c: LIB.rug });

// ── Tall windows (cool moonlight; glow planes live in the environment) ─────

for (const cx of [-4.6, 4.6]) {
  const w = 1.8;
  const h = 2.4;
  const cy = 2.1;
  boxes.push({
    p: [cx, cy + h / 2, -5.16],
    s: [w, 0.1, 0.1],
    c: LIB.windowFrame,
  });
  boxes.push({
    p: [cx, cy - h / 2, -5.16],
    s: [w, 0.1, 0.1],
    c: LIB.windowFrame,
  });
  boxes.push({
    p: [cx - w / 2, cy, -5.16],
    s: [0.1, h, 0.1],
    c: LIB.windowFrame,
  });
  boxes.push({
    p: [cx + w / 2, cy, -5.16],
    s: [0.1, h, 0.1],
    c: LIB.windowFrame,
  });
  boxes.push({ p: [cx, cy, -5.16], s: [0.05, h, 0.06], c: LIB.windowFrame });
  boxes.push({
    p: [cx, cy - h / 6, -5.16],
    s: [w, 0.05, 0.06],
    c: LIB.windowFrame,
  });
  boxes.push({
    p: [cx, cy + h / 6, -5.16],
    s: [w, 0.05, 0.06],
    c: LIB.windowFrame,
  });
  boxes.push({
    p: [cx, cy - h / 2 - 0.08, -5.1],
    s: [w + 0.24, 0.07, 0.22],
    c: LIB.windowFrame,
  });
}

// ── Bookshelves: three units on the back wall, two on the left ─────────────

const rand = lcg(20260817);

function shelfUnit(cx: number, cz: number, ry: number) {
  const w = 2.7;
  const h = 3.0;
  const d = 0.34;
  const put = (
    dx: number,
    dy: number,
    dz: number,
    s: [number, number, number],
    c: string,
  ) => {
    const cos = Math.cos(ry);
    const sin = Math.sin(ry);
    boxes.push({
      p: [cx + dx * cos + dz * sin, dy, cz + dz * cos - dx * sin],
      s,
      ry,
      c,
    });
  };
  // carcass
  put(0, h / 2, 0, [w, h, d], LIB.wood);
  // shelf rows of books, inset into the front face
  for (let row = 0; row < 4; row++) {
    const shelfY = 0.45 + row * 0.68;
    put(0, shelfY - 0.04, -d / 2 + 0.02, [w - 0.16, 0.05, 0.1], "#553823");
    let x = -w / 2 + 0.16;
    while (x < w / 2 - 0.24) {
      const bw = 0.1 + rand() * 0.1;
      const bh = 0.3 + rand() * 0.16;
      const color = BOOK_COLORS[Math.floor(rand() * BOOK_COLORS.length)]!;
      put(x + bw / 2, shelfY + bh / 2, -d / 2 - 0.04, [bw, bh, 0.16], color);
      x += bw + 0.015;
    }
  }
}

// Back-wall units face the room (+z), i.e. rotated a half turn.
shelfUnit(-3.2, -5.02, Math.PI);
shelfUnit(-0.2, -5.02, Math.PI);
shelfUnit(2.8, -5.02, Math.PI);
shelfUnit(-6.32, -1.6, -Math.PI / 2);
shelfUnit(-6.32, 1.6, -Math.PI / 2);

// ── Long tables + chairs + banker's lamps ──────────────────────────────────

for (const tx of [-1.9, 2.5]) {
  boxes.push({ p: [tx, 0.74, -1.6], s: [3.3, 0.08, 1.15], c: LIB.tableTop });
  for (const [lx, lz] of [
    [-1.5, -0.42],
    [1.5, -0.42],
    [-1.5, 0.42],
    [1.5, 0.42],
  ] as const) {
    cylinders.push({
      p: [tx + lx, 0.36, -1.6 + lz],
      s: [0.09, 0.72, 0.09],
      c: LIB.wood,
    });
  }
  // two banker's lamps per table
  for (const lx of [-0.8, 0.8]) {
    cylinders.push({
      p: [tx + lx, 0.82, -1.6],
      s: [0.09, 0.05, 0.09],
      c: LIB.brass,
    });
    cylinders.push({
      p: [tx + lx, 0.92, -1.6],
      s: [0.025, 0.18, 0.025],
      c: LIB.brass,
    });
    cones.push({
      p: [tx + lx, 1.04, -1.6],
      s: [0.3, 0.14, 0.22],
      c: LIB.bankerGreen,
    });
  }
}

// chairs for the table seats
for (const seat of LIBRARY_SEATS.slice(0, 8)) {
  const cos = Math.cos(seat.rotationY);
  const sin = Math.sin(seat.rotationY);
  const put = (
    dx: number,
    dy: number,
    dz: number,
    s: [number, number, number],
    c: string,
    cyl = false,
  ) => {
    const p: [number, number, number] = [
      seat.position[0] + dx * cos + dz * sin,
      dy,
      seat.position[2] + dz * cos - dx * sin,
    ];
    if (cyl) cylinders.push({ p, s, c });
    else boxes.push({ p, s, ry: seat.rotationY, c });
  };
  put(0, 0.45, 0.05, [0.46, 0.07, 0.46], LIB.chair);
  put(0, 0.75, 0.26, [0.46, 0.55, 0.07], LIB.chair);
  for (const [lx, lz] of [
    [-0.18, -0.13],
    [0.18, -0.13],
    [-0.18, 0.23],
    [0.18, 0.23],
  ] as const) {
    put(lx, 0.21, lz, [0.05, 0.42, 0.05], LIB.wood, true);
  }
}

// lone study desks (seats 8 + 9): desk + chair, café-style station
for (const seat of LIBRARY_SEATS.slice(8)) {
  const cos = Math.cos(seat.rotationY);
  const sin = Math.sin(seat.rotationY);
  const put = (
    dx: number,
    dy: number,
    dz: number,
    s: [number, number, number],
    c: string,
    cyl = false,
  ) => {
    const p: [number, number, number] = [
      seat.position[0] + dx * cos + dz * sin,
      dy,
      seat.position[2] + dz * cos - dx * sin,
    ];
    if (cyl) cylinders.push({ p, s, c });
    else boxes.push({ p, s, ry: seat.rotationY, c });
  };
  put(0, 0.73, -0.55, [1.15, 0.07, 0.62], LIB.tableTop);
  for (const [lx, lz] of [
    [-0.5, -0.31],
    [0.5, -0.31],
    [-0.5, -0.79],
    [0.5, -0.79],
  ] as const) {
    put(lx, 0.35, lz, [0.07, 0.7, 0.07], LIB.wood, true);
  }
  put(0, 0.45, 0.05, [0.46, 0.07, 0.46], LIB.chair);
  put(0, 0.75, 0.26, [0.46, 0.55, 0.07], LIB.chair);
  for (const [lx, lz] of [
    [-0.18, -0.13],
    [0.18, -0.13],
    [-0.18, 0.23],
    [0.18, 0.23],
  ] as const) {
    put(lx, 0.21, lz, [0.05, 0.42, 0.05], LIB.wood, true);
  }
  // a little reading stack
  put(-0.3, 0.79, -0.6, [0.28, 0.05, 0.2], BOOK_COLORS[0]!);
  put(-0.28, 0.835, -0.61, [0.24, 0.04, 0.18], BOOK_COLORS[2]!);
}

// ── Props: globe, fern, librarian trolley ──────────────────────────────────

// globe by the right wall
cylinders.push({ p: [5.6, 0.45, -3.6], s: [0.5, 0.9, 0.5], c: LIB.wood });
blobs.push({ p: [5.6, 1.14, -3.6], s: [0.52, 0.52, 0.52], c: LIB.globe });

// fern in the left front corner
cylinders.push({ p: [-5.7, 0.32, 3.6], s: [0.6, 0.64, 0.6], c: LIB.plantPot });
blobs.push({ p: [-5.7, 1.0, 3.6], s: [0.95, 1.05, 0.95], c: LIB.leaf });
blobs.push({ p: [-5.4, 0.8, 3.75], s: [0.55, 0.6, 0.55], c: LIB.leafDark });

// book trolley near the shelves
boxes.push({ p: [5.4, 0.5, -4.6], s: [0.9, 0.06, 0.45], c: LIB.wood });
boxes.push({ p: [5.4, 0.2, -4.6], s: [0.9, 0.06, 0.45], c: LIB.wood });
for (let i = 0; i < 5; i++) {
  boxes.push({
    p: [5.15 + i * 0.13, 0.66, -4.6],
    s: [0.1, 0.26, 0.3],
    c: BOOK_COLORS[(i * 2) % BOOK_COLORS.length]!,
  });
}

// ── Pendants (brass, warmer + dimmer than the café) ────────────────────────

const PENDANT_POSITIONS: [number, number, number][] = [
  [-1.9, 2.6, -1.6],
  [2.5, 2.6, -1.6],
  [0.2, 2.7, 1.8],
];

for (const [px, py, pz] of PENDANT_POSITIONS) {
  cylinders.push({
    p: [px, (BEAM_Y + py) / 2, pz],
    s: [0.025, BEAM_Y - py + 0.15, 0.025],
    c: LIB.wood,
  });
  cones.push({ p: [px, py + 0.08, pz], s: [0.5, 0.36, 0.5], c: LIB.brass });
}

export const LIBRARY_ENVIRONMENT: RoomEnvironment = {
  seats: LIBRARY_SEATS,
  specs: { boxes, cylinders, cones, blobs },
  background: LIB.night,
  fog: [LIB.night, 16, 30],
  ambient: { color: "#d5cdb4", intensity: 0.8 },
  hemisphere: { sky: "#e6e2d0", ground: "#6e5540", intensity: 0.55 },
  directional: { color: LIB.moonGlow, intensity: 0.9, position: [-3, 6, -9] },
  pendants: PENDANT_POSITIONS.map((position) => ({
    position,
    bulbColor: LIB.bulb,
    lightColor: LIB.glow,
    intensity: 2.2,
  })),
  windowGlows: [-4.6, 4.6].map((cx) => ({
    position: [cx, 2.1, -5.185] as [number, number, number],
    size: [1.7, 2.3] as [number, number],
    color: LIB.moonGlow,
    intensity: 1.0,
  })),
  fillLights: [
    // warm pools over the two tables (banker lamps doing their job)
    {
      position: [-1.9, 1.6, -1.6],
      color: "#ffd9a0",
      intensity: 1.4,
      distance: 5,
    },
    {
      position: [2.5, 1.6, -1.6],
      color: "#ffd9a0",
      intensity: 1.4,
      distance: 5,
    },
    { position: [0, 1.8, 3.0], color: "#ffcf96", intensity: 0.6, distance: 8 },
  ],
};
