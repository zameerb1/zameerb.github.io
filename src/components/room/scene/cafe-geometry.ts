import { CAFE, SEATS, type Seat } from "./palette";
import type { Spec } from "./instanced";

/**
 * Pure layout data for the café: every box/cylinder/cone/blob instance in
 * the room. Kept out of React so it's computed once and easy to eyeball.
 *
 * Coordinates: x → right, z → toward the camera; the back wall (with the
 * windows) sits at z = -5.2. Floor spans 13 × 10.4.
 */

/** Rotate a local offset around a seat's origin. */
export function place(
  seat: Seat,
  dx: number,
  dy: number,
  dz: number,
): [number, number, number] {
  const cos = Math.cos(seat.rotationY);
  const sin = Math.sin(seat.rotationY);
  return [
    seat.position[0] + dx * cos + dz * sin,
    dy,
    seat.position[2] + dz * cos - dx * sin,
  ];
}

const boxes: Spec[] = [];
const cylinders: Spec[] = [];
const cones: Spec[] = [];
const blobs: Spec[] = [];

// ── Architecture ────────────────────────────────────────────────────────────

// Floor slab + skirting lip.
boxes.push({ p: [0, -0.09, 0], s: [13, 0.18, 10.4], c: CAFE.floor });
boxes.push({ p: [0, -0.21, 0], s: [13.3, 0.1, 10.7], c: CAFE.skirt });

// Walls: back + left + right (front stays open toward the camera).
boxes.push({ p: [0, 2.1, -5.28], s: [13, 4.2, 0.16], c: CAFE.wall });
boxes.push({ p: [-6.58, 2.1, 0], s: [0.16, 4.2, 10.4], c: CAFE.wall });
boxes.push({ p: [6.58, 2.1, 0], s: [0.16, 4.2, 10.4], c: CAFE.wall });

// Wainscot strips.
boxes.push({ p: [0, 0.55, -5.19], s: [13, 1.1, 0.06], c: CAFE.wainscot });
boxes.push({ p: [-6.49, 0.55, 0], s: [0.06, 1.1, 10.4], c: CAFE.wainscot });
boxes.push({ p: [6.49, 0.55, 0], s: [0.06, 1.1, 10.4], c: CAFE.wainscot });

// Ceiling beams the pendants hang from.
const BEAM_Y = 3.78;
boxes.push({ p: [0, BEAM_Y, -0.8], s: [13, 0.16, 0.2], c: CAFE.wood });
boxes.push({ p: [0, BEAM_Y, -3.4], s: [13, 0.16, 0.2], c: CAFE.wood });

// Rug under the center tables (flattened cylinder).
cylinders.push({ p: [0, 0.012, -0.8], s: [7.4, 0.024, 5.2], c: CAFE.rug });

// ── Windows (two, on the back wall) ─────────────────────────────────────────

for (const cx of [-2.6, 1.4]) {
  const w = 2.3;
  const h = 1.7;
  const cy = 1.85;
  // frame
  boxes.push({
    p: [cx, cy + h / 2, -5.16],
    s: [w, 0.1, 0.1],
    c: CAFE.windowFrame,
  });
  boxes.push({
    p: [cx, cy - h / 2, -5.16],
    s: [w, 0.1, 0.1],
    c: CAFE.windowFrame,
  });
  boxes.push({
    p: [cx - w / 2, cy, -5.16],
    s: [0.1, h, 0.1],
    c: CAFE.windowFrame,
  });
  boxes.push({
    p: [cx + w / 2, cy, -5.16],
    s: [0.1, h, 0.1],
    c: CAFE.windowFrame,
  });
  // mullions
  boxes.push({ p: [cx, cy, -5.16], s: [0.05, h, 0.06], c: CAFE.windowFrame });
  boxes.push({ p: [cx, cy, -5.16], s: [w, 0.05, 0.06], c: CAFE.windowFrame });
  // sill
  boxes.push({
    p: [cx, cy - h / 2 - 0.08, -5.1],
    s: [w + 0.24, 0.07, 0.22],
    c: CAFE.windowFrame,
  });
}

// ── Coffee counter along the left wall ──────────────────────────────────────

boxes.push({ p: [-5.7, 0.5, -1.2], s: [1.0, 1.0, 3.6], c: CAFE.counterBody });
boxes.push({ p: [-5.7, 1.03, -1.2], s: [1.16, 0.07, 3.8], c: CAFE.counterTop });
// espresso machine
boxes.push({ p: [-5.7, 1.3, -1.9], s: [0.62, 0.46, 0.62], c: CAFE.machine });
boxes.push({ p: [-5.7, 1.56, -1.9], s: [0.68, 0.08, 0.68], c: CAFE.wood });
// wall shelves with mugs and jars
for (const sy of [1.9, 2.4]) {
  boxes.push({ p: [-6.34, sy, -1.2], s: [0.3, 0.05, 2.6], c: CAFE.wood });
}
for (let i = 0; i < 5; i++) {
  cylinders.push({
    p: [-6.32, 1.98, -2.3 + i * 0.55],
    s: [0.16, 0.16, 0.16],
    c: CAFE.mug,
  });
}
for (let i = 0; i < 3; i++) {
  cylinders.push({
    p: [-6.32, 2.53, -2.1 + i * 0.8],
    s: [0.2, 0.26, 0.2],
    c: [CAFE.book1, CAFE.leaf, CAFE.lampShade][i]!,
  });
}

// ── Window bar (stool seats face the glass) ─────────────────────────────────

boxes.push({ p: [1.35, 0.98, -4.55], s: [5.7, 0.07, 0.42], c: CAFE.deskTop });
// bar brackets
for (const bx of [-0.9, 1.35, 3.6]) {
  boxes.push({ p: [bx, 0.7, -4.68], s: [0.08, 0.5, 0.14], c: CAFE.wood });
}

// ── Desk stations + stools from seat data ───────────────────────────────────

for (const seat of SEATS) {
  if (seat.bar) {
    // stool: seat disc, center leg, foot ring
    cylinders.push({
      p: place(seat, 0, 0.56, 0),
      s: [0.38, 0.08, 0.38],
      c: CAFE.chairSeat,
    });
    cylinders.push({
      p: place(seat, 0, 0.28, 0),
      s: [0.07, 0.56, 0.07],
      c: CAFE.wood,
    });
    cylinders.push({
      p: place(seat, 0, 0.02, 0),
      s: [0.3, 0.04, 0.3],
      c: CAFE.wood,
    });
    // mug on the bar
    cylinders.push({
      p: place(seat, 0.22, 1.07, -0.45),
      s: [0.1, 0.12, 0.1],
      c: CAFE.mug,
    });
    continue;
  }

  // desk top + legs
  boxes.push({
    p: place(seat, 0, 0.73, -0.55),
    s: [1.15, 0.07, 0.62],
    ry: seat.rotationY,
    c: CAFE.deskTop,
  });
  for (const [lx, lz] of [
    [-0.5, -0.31],
    [0.5, -0.31],
    [-0.5, -0.79],
    [0.5, -0.79],
  ] as const) {
    cylinders.push({
      p: place(seat, lx, 0.35, lz),
      s: [0.07, 0.7, 0.07],
      c: CAFE.wood,
    });
  }

  // chair: seat, back, legs
  boxes.push({
    p: place(seat, 0, 0.45, 0.05),
    s: [0.46, 0.07, 0.46],
    ry: seat.rotationY,
    c: CAFE.chairSeat,
  });
  boxes.push({
    p: place(seat, 0, 0.75, 0.26),
    s: [0.46, 0.55, 0.07],
    ry: seat.rotationY,
    c: CAFE.chairSeat,
  });
  for (const [lx, lz] of [
    [-0.18, -0.13],
    [0.18, -0.13],
    [-0.18, 0.23],
    [0.18, 0.23],
  ] as const) {
    cylinders.push({
      p: place(seat, lx, 0.21, lz),
      s: [0.05, 0.42, 0.05],
      c: CAFE.wood,
    });
  }

  // mug on every desk
  cylinders.push({
    p: place(seat, 0.32, 0.82, -0.48),
    s: [0.1, 0.12, 0.1],
    c: CAFE.mug,
  });
}

// Book stacks on a few desks (positions relative to those seats).
const bookSeats = [SEATS[0]!, SEATS[2]!, SEATS[4]!];
const bookColors = [CAFE.book1, CAFE.book2, CAFE.book3];
bookSeats.forEach((seat, si) => {
  for (let i = 0; i < 3; i++) {
    boxes.push({
      p: place(seat, -0.34, 0.785 + i * 0.045, -0.62),
      s: [0.3 - i * 0.03, 0.045, 0.22],
      ry: seat.rotationY + (i - 1) * 0.25,
      c: bookColors[(si + i) % 3]!,
    });
  }
});

// ── Plants ──────────────────────────────────────────────────────────────────

const plantAt = (x: number, z: number, scale: number) => {
  cylinders.push({
    p: [x, 0.3 * scale, z],
    s: [0.55 * scale, 0.6 * scale, 0.55 * scale],
    c: CAFE.plantPot,
  });
  blobs.push({
    p: [x, 0.95 * scale, z],
    s: [0.9 * scale, 1.0 * scale, 0.9 * scale],
    c: CAFE.leaf,
  });
  blobs.push({
    p: [x + 0.28 * scale, 0.75 * scale, z + 0.1 * scale],
    s: [0.55 * scale, 0.6 * scale, 0.55 * scale],
    c: CAFE.leafDark,
  });
  blobs.push({
    p: [x - 0.26 * scale, 0.8 * scale, z - 0.12 * scale],
    s: [0.5 * scale, 0.55 * scale, 0.5 * scale],
    c: CAFE.leaf,
  });
};
plantAt(-5.6, -4.4, 1.15);
plantAt(6.0, -4.3, 1.0);
plantAt(5.9, 3.6, 0.85);

// ── Pendant lamps (shade cones; lights live in the scene component) ─────────

export const PENDANTS: [number, number, number][] = [
  [-3.1, 2.55, -0.8],
  [0, 2.55, -0.8],
  [3.1, 2.55, -0.8],
];

for (const [px, py, pz] of PENDANTS) {
  // cord from beam
  cylinders.push({
    p: [px, (BEAM_Y + py) / 2, pz],
    s: [0.025, BEAM_Y - py + 0.15, 0.025],
    c: CAFE.cord,
  });
  cones.push({
    p: [px, py + 0.08, pz],
    s: [0.55, 0.4, 0.55],
    c: CAFE.lampShade,
  });
}

export const CAFE_SPECS = { boxes, cylinders, cones, blobs };

import type { RoomEnvironment } from "./environment";

export const CAFE_ENVIRONMENT: RoomEnvironment = {
  seats: SEATS,
  specs: CAFE_SPECS,
  background: CAFE.dusk,
  fog: [CAFE.dusk, 16, 30],
  ambient: { color: "#d9b18c", intensity: 0.65 },
  hemisphere: { sky: "#ffe6c0", ground: "#7a5230", intensity: 0.45 },
  directional: {
    color: CAFE.windowGlow,
    intensity: 1.0,
    position: [1.5, 6, -9],
  },
  pendants: PENDANTS.map((position) => ({
    position,
    bulbColor: CAFE.bulb,
    lightColor: CAFE.glow,
    intensity: 2.4,
  })),
  windowGlows: [-2.6, 1.4].map((cx) => ({
    position: [cx, 1.85, -5.185] as [number, number, number],
    size: [2.2, 1.6] as [number, number],
    color: CAFE.windowGlow,
    intensity: 1.5,
  })),
  fillLights: [
    {
      position: [-0.6, 2.2, -4.6],
      color: CAFE.windowGlow,
      intensity: 1.6,
      distance: 7,
    },
    {
      position: [0, 1.8, 3.2],
      color: "#ffcf96",
      intensity: 0.7,
      distance: 8,
    },
  ],
};
