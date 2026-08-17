"use client";

import { OrbitControls } from "@react-three/drei";
import { Avatar } from "./avatar";
import { CAFE_SPECS, PENDANTS } from "./cafe-geometry";
import { Blobs, Boxes, Cones, Cylinders } from "./instanced";
import { CAFE, SEATS } from "./palette";
import { useRoomStore } from "@/lib/room/store";
import type { AvatarConfig } from "@/lib/room/protocol";

/** Where the local player sits when presence is offline (solo mode). */
const FALLBACK_SEAT_ID = 4;

export function CafeScene({
  handle,
  selfConfig = {},
}: {
  handle: string;
  selfConfig?: AvatarConfig;
}) {
  const occupants = useRoomStore((s) => s.occupants);
  const selfSeatId = useRoomStore((s) => s.selfSeatId);
  const status = useRoomStore((s) => s.status);

  const online = status === "connected";
  const mySeatId = online ? selfSeatId : FALLBACK_SEAT_ID;
  return (
    <>
      <color attach="background" args={[CAFE.dusk]} />
      <fog attach="fog" args={[CAFE.dusk, 16, 30]} />

      {/* warm base light */}
      <ambientLight intensity={0.65} color="#d9b18c" />
      <hemisphereLight intensity={0.45} color="#ffe6c0" groundColor="#7a5230" />

      {/* dusk light through the back windows */}
      <directionalLight
        position={[1.5, 6, -9]}
        intensity={1.0}
        color={CAFE.windowGlow}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
        shadow-radius={6}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-camera-near={1}
        shadow-camera-far={22}
      />

      {/* pendant lamps: glow bulb + pool of light */}
      {PENDANTS.map(([x, y, z]) => (
        <group key={`${x}${z}`}>
          <mesh position={[x, y - 0.02, z]}>
            <sphereGeometry args={[0.09, 12, 10]} />
            <meshStandardMaterial
              color={CAFE.bulb}
              emissive={CAFE.bulb}
              emissiveIntensity={2.2}
            />
          </mesh>
          <pointLight
            position={[x, y - 0.12, z]}
            intensity={2.4}
            distance={5.5}
            decay={1.7}
            color={CAFE.glow}
          />
        </group>
      ))}

      {/* glowing window panes */}
      {[-2.6, 1.4].map((cx) => (
        <mesh key={cx} position={[cx, 1.85, -5.185]}>
          <planeGeometry args={[2.2, 1.6]} />
          <meshStandardMaterial
            color={CAFE.windowGlow}
            emissive={CAFE.windowGlow}
            emissiveIntensity={1.5}
          />
        </mesh>
      ))}
      {/* soft light spilling in from the windows */}
      <pointLight
        position={[-0.6, 2.2, -4.6]}
        intensity={1.6}
        distance={7}
        decay={1.8}
        color={CAFE.windowGlow}
      />

      {/* the room itself: four instanced pools */}
      <Boxes items={CAFE_SPECS.boxes} />
      <Cylinders items={CAFE_SPECS.cylinders} />
      <Cones items={CAFE_SPECS.cones} />
      <Blobs items={CAFE_SPECS.blobs} />

      {/* the local player (server-assigned seat when presence is online) */}
      {mySeatId !== null && SEATS[mySeatId] ? (
        <Avatar
          seat={SEATS[mySeatId]!}
          handle={handle}
          colorSeed={handle}
          isSelf
          config={selfConfig}
        />
      ) : null}

      {/* everyone else in the room */}
      {online
        ? occupants
            .filter((o) => o.seatId !== selfSeatId && SEATS[o.seatId])
            .map((o) => (
              <Avatar
                key={o.userId}
                seat={SEATS[o.seatId]!}
                handle={o.handle}
                colorSeed={o.userId}
                session={o.session}
                config={o.avatarConfig}
              />
            ))
        : null}

      {/* gentle warm fill so the front of the room never goes muddy */}
      <pointLight
        position={[0, 1.8, 3.2]}
        intensity={0.7}
        distance={8}
        decay={2}
        color="#ffcf96"
      />

      <OrbitControls
        makeDefault
        target={[0, 1, -0.8]}
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={4.5}
        maxDistance={11}
        minPolarAngle={0.6}
        maxPolarAngle={Math.PI * 0.44}
        minAzimuthAngle={-0.95}
        maxAzimuthAngle={0.95}
      />
    </>
  );
}
