"use client";

import { OrbitControls } from "@react-three/drei";
import { Avatar } from "./avatar";
import { CAFE_ENVIRONMENT } from "./cafe-geometry";
import { LIBRARY_ENVIRONMENT } from "./library-geometry";
import { Blobs, Boxes, Cones, Cylinders } from "./instanced";
import type { RoomEnvironment, RoomKind } from "./environment";
import { useRoomStore } from "@/lib/room/store";
import type { AvatarConfig } from "@/lib/room/protocol";

const ENVIRONMENTS: Record<RoomKind, RoomEnvironment> = {
  cafe: CAFE_ENVIRONMENT,
  library: LIBRARY_ENVIRONMENT,
};

/** Where the local player sits when presence is offline (solo mode). */
const FALLBACK_SEAT_ID = 4;

export function RoomScene({
  kind,
  handle,
  selfConfig = {},
}: {
  kind: RoomKind;
  handle: string;
  selfConfig?: AvatarConfig;
}) {
  const env = ENVIRONMENTS[kind];
  const occupants = useRoomStore((s) => s.occupants);
  const selfSeatId = useRoomStore((s) => s.selfSeatId);
  const status = useRoomStore((s) => s.status);

  const online = status === "connected";
  const mySeatId = online ? selfSeatId : FALLBACK_SEAT_ID;
  const seats = env.seats;

  return (
    <>
      <color attach="background" args={[env.background]} />
      <fog attach="fog" args={env.fog} />

      <ambientLight
        intensity={env.ambient.intensity}
        color={env.ambient.color}
      />
      <hemisphereLight
        intensity={env.hemisphere.intensity}
        color={env.hemisphere.sky}
        groundColor={env.hemisphere.ground}
      />

      <directionalLight
        position={env.directional.position}
        intensity={env.directional.intensity}
        color={env.directional.color}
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

      {env.pendants.map((pendant) => (
        <group key={pendant.position.join(",")}>
          <mesh
            position={[
              pendant.position[0],
              pendant.position[1] - 0.02,
              pendant.position[2],
            ]}
          >
            <sphereGeometry args={[0.09, 12, 10]} />
            <meshStandardMaterial
              color={pendant.bulbColor}
              emissive={pendant.bulbColor}
              emissiveIntensity={2.2}
            />
          </mesh>
          <pointLight
            position={[
              pendant.position[0],
              pendant.position[1] - 0.12,
              pendant.position[2],
            ]}
            intensity={pendant.intensity}
            distance={5.5}
            decay={1.7}
            color={pendant.lightColor}
          />
        </group>
      ))}

      {env.windowGlows.map((glow) => (
        <mesh key={glow.position.join(",")} position={glow.position}>
          <planeGeometry args={glow.size} />
          <meshStandardMaterial
            color={glow.color}
            emissive={glow.color}
            emissiveIntensity={glow.intensity}
          />
        </mesh>
      ))}

      {env.fillLights.map((light) => (
        <pointLight
          key={light.position.join(",")}
          position={light.position}
          intensity={light.intensity}
          distance={light.distance}
          decay={1.9}
          color={light.color}
        />
      ))}

      <Boxes items={env.specs.boxes} />
      <Cylinders items={env.specs.cylinders} />
      <Cones items={env.specs.cones} />
      <Blobs items={env.specs.blobs} />

      {mySeatId !== null && seats[mySeatId] ? (
        <Avatar
          seat={seats[mySeatId]!}
          handle={handle}
          colorSeed={handle}
          isSelf
          config={selfConfig}
        />
      ) : null}

      {online
        ? occupants
            .filter((o) => o.seatId !== selfSeatId && seats[o.seatId])
            .map((o) => (
              <Avatar
                key={o.userId}
                seat={seats[o.seatId]!}
                handle={o.handle}
                colorSeed={o.userId}
                session={o.session}
                config={o.avatarConfig}
              />
            ))
        : null}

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
