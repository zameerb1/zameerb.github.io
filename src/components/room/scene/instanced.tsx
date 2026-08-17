"use client";

import { Instance, Instances } from "@react-three/drei";

/**
 * The whole café is built from four instanced primitive pools (boxes,
 * cylinders, cones, blobs) with per-instance color — the entire furniture
 * set costs a handful of draw calls.
 */

export type Spec = {
  /** Position. */
  p: [number, number, number];
  /** Scale of the unit primitive. */
  s: [number, number, number];
  /** Y rotation (radians). */
  ry?: number;
  /** Color. */
  c: string;
};

type PoolProps = { items: Spec[] };

function pool(geometry: React.ReactNode) {
  function Pool({ items }: PoolProps) {
    return (
      <Instances limit={items.length} castShadow receiveShadow>
        {geometry}
        <meshStandardMaterial roughness={0.95} metalness={0} />
        {items.map((item, i) => (
          <Instance
            key={i}
            position={item.p}
            scale={item.s}
            rotation-y={item.ry ?? 0}
            color={item.c}
          />
        ))}
      </Instances>
    );
  }
  return Pool;
}

/** Unit cube. */
export const Boxes = pool(<boxGeometry />);

/** Unit cylinder: scale [diameter, height, diameter]. */
export const Cylinders = pool(<cylinderGeometry args={[0.5, 0.5, 1, 14]} />);

/** Unit cone (lamp shades): scale [diameter, height, diameter]. */
export const Cones = pool(
  <cylinderGeometry args={[0.16, 0.5, 1, 14, 1, true]} />,
);

/** Faceted blob (plant foliage): scale ~= diameter. */
export const Blobs = pool(<icosahedronGeometry args={[0.5, 0]} />);
