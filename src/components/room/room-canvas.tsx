"use client";

import { Canvas } from "@react-three/fiber";
import { RoomScene } from "./scene/room-scene";
import type { RoomKind } from "./scene/environment";
import type { AvatarConfig } from "@/lib/room/protocol";

export default function RoomCanvas({
  kind,
  handle,
  selfConfig,
}: {
  kind: RoomKind;
  handle: string;
  selfConfig?: AvatarConfig;
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [4.8, 3.5, 7.2], fov: 42 }}
      className="!absolute inset-0"
    >
      <RoomScene kind={kind} handle={handle} selfConfig={selfConfig} />
    </Canvas>
  );
}
