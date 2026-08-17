/**
 * Café material palette — warm dusk interior. Flat colors on standard
 * materials; the lighting does the rest.
 */
export const CAFE = {
  dusk: "#241b22", // scene background / fog
  floor: "#8a5a3b",
  skirt: "#6f4630",
  wall: "#e6d3b4",
  wainscot: "#7c5a41",
  ceiling: "#d9c39a",
  rug: "#b66a4a",
  deskTop: "#b08050",
  wood: "#5c4636",
  chairSeat: "#c98d5f",
  counterBody: "#6b4a36",
  counterTop: "#d9c39a",
  machine: "#3d3730",
  lampShade: "#c9903f",
  cord: "#3a2c22",
  bulb: "#ffd9a0",
  glow: "#ffc37a",
  windowFrame: "#5c4636",
  windowGlow: "#ffd9a0",
  plantPot: "#a85f41",
  leaf: "#6f8a58",
  leafDark: "#557041",
  mug: "#e9e2d0",
  book1: "#b66a4a",
  book2: "#6f8a58",
  book3: "#c9903f",
  skin: "#e8b48f",
  sweater: "#6f8a58",
  pants: "#5c4636",
  hair: "#4a3226",
} as const;

/** One seat a player can occupy: where the chair is and which way it faces. */
export type Seat = {
  id: number;
  /** Chair position on the floor. */
  position: [number, number, number];
  /** Y rotation of the whole station; 0 faces -z (the back wall). */
  rotationY: number;
  /** True for the window bar (stool, no desk lamp). */
  bar?: boolean;
};

/**
 * Ten stations: two relaxed rows of three desks facing the back windows,
 * plus a four-stool window bar. Seat ids are stable — M3's server assigns
 * players to them.
 */
export const SEATS: Seat[] = [
  // Row A (nearer the windows)
  { id: 0, position: [-3.1, 0, -2.2], rotationY: 0 },
  { id: 1, position: [0, 0, -2.4], rotationY: 0 },
  { id: 2, position: [3.1, 0, -2.2], rotationY: 0 },
  // Row B
  { id: 3, position: [-3.3, 0, 0.6], rotationY: 0.18 },
  { id: 4, position: [0, 0, 0.8], rotationY: 0 },
  { id: 5, position: [3.3, 0, 0.6], rotationY: -0.18 },
  // Window bar along the back wall
  { id: 6, position: [-0.9, 0, -4.05], rotationY: 0, bar: true },
  { id: 7, position: [0.6, 0, -4.05], rotationY: 0, bar: true },
  { id: 8, position: [2.1, 0, -4.05], rotationY: 0, bar: true },
  { id: 9, position: [3.6, 0, -4.05], rotationY: 0, bar: true },
];
