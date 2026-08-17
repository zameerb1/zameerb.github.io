import type { Seat } from "./palette";
import type { Spec } from "./instanced";

/**
 * Everything that makes one room different from another: geometry pools,
 * seats, and lighting. The scene component consumes this blindly, so a new
 * environment is pure data + a palette.
 */
export type RoomEnvironment = {
  seats: Seat[];
  specs: {
    boxes: Spec[];
    cylinders: Spec[];
    cones: Spec[];
    blobs: Spec[];
  };
  background: string;
  /** [color, near, far] */
  fog: [string, number, number];
  ambient: { color: string; intensity: number };
  hemisphere: { sky: string; ground: string; intensity: number };
  directional: {
    color: string;
    intensity: number;
    position: [number, number, number];
  };
  pendants: {
    position: [number, number, number];
    bulbColor: string;
    lightColor: string;
    intensity: number;
  }[];
  windowGlows: {
    position: [number, number, number];
    size: [number, number];
    color: string;
    intensity: number;
  }[];
  fillLights: {
    position: [number, number, number];
    color: string;
    intensity: number;
    distance: number;
  }[];
};

export type RoomKind = "cafe" | "library";
