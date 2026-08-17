"use client";

import { Canvas } from "@react-three/fiber";
import { CafeScene } from "./scene/cafe-scene";

export default function CafeCanvas({ handle }: { handle: string }) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [4.8, 3.5, 7.2], fov: 42 }}
      className="!absolute inset-0"
    >
      <CafeScene handle={handle} />
    </Canvas>
  );
}
