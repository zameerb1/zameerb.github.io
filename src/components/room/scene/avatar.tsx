"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import type { Group, Mesh } from "three";
import { CAFE, type Seat } from "./palette";
import { formatClock } from "@/lib/time";
import { useTimerStore } from "@/lib/timer/store";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(REDUCED_MOTION_QUERY);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false,
  );
}

type AvatarProps = {
  seat: Seat;
  handle: string;
  /** The local player's avatar reads the live timer for its nameplate. */
  isSelf?: boolean;
};

/**
 * Chunky "bean" avatar seated at a station: capsule body, round head,
 * arms resting toward the desk. Motion is a gentle procedural breath +
 * typing bob — no animation system, per the brief.
 */
export function Avatar({ seat, handle, isSelf = false }: AvatarProps) {
  const torso = useRef<Mesh>(null);
  const arms = useRef<Group>(null);
  const reduced = usePrefersReducedMotion();

  const sitY = seat.bar ? 0.13 : 0;

  useFrame(({ clock }) => {
    if (reduced) return;
    const t = clock.elapsedTime;
    if (torso.current) {
      torso.current.scale.y = 1 + Math.sin(t * 1.7) * 0.018;
    }
    if (arms.current) {
      const typing = useTimerStore.getState().phase === "running";
      arms.current.position.y = typing ? Math.sin(t * 8.5) * 0.008 : 0;
    }
  });

  return (
    <group position={seat.position} rotation-y={seat.rotationY}>
      {/* torso */}
      <mesh ref={torso} position={[0, 0.82 + sitY, 0]} castShadow>
        <capsuleGeometry args={[0.21, 0.2, 6, 12]} />
        <meshStandardMaterial color={CAFE.sweater} roughness={0.95} />
      </mesh>
      {/* head */}
      <mesh position={[0, 1.18 + sitY, 0]} castShadow>
        <sphereGeometry args={[0.175, 20, 16]} />
        <meshStandardMaterial color={CAFE.skin} roughness={0.9} />
      </mesh>
      {/* hair cap */}
      <mesh position={[0, 1.26 + sitY, 0.03]} scale={[1, 0.72, 1]}>
        <sphereGeometry args={[0.175, 20, 16]} />
        <meshStandardMaterial color={CAFE.hair} roughness={0.95} />
      </mesh>
      {/* arms reaching the desk */}
      <group ref={arms}>
        <mesh
          position={[-0.17, 0.88 + sitY, -0.16]}
          rotation-x={-1.15}
          castShadow
        >
          <capsuleGeometry args={[0.05, 0.2, 4, 8]} />
          <meshStandardMaterial color={CAFE.sweater} roughness={0.95} />
        </mesh>
        <mesh
          position={[0.17, 0.88 + sitY, -0.16]}
          rotation-x={-1.15}
          castShadow
        >
          <capsuleGeometry args={[0.05, 0.2, 4, 8]} />
          <meshStandardMaterial color={CAFE.sweater} roughness={0.95} />
        </mesh>
      </group>
      {/* thighs tucked under the desk */}
      <mesh position={[-0.09, 0.55 + sitY, -0.14]} rotation-x={-1.35}>
        <capsuleGeometry args={[0.07, 0.16, 4, 8]} />
        <meshStandardMaterial color={CAFE.pants} roughness={0.95} />
      </mesh>
      <mesh position={[0.09, 0.55 + sitY, -0.14]} rotation-x={-1.35}>
        <capsuleGeometry args={[0.07, 0.16, 4, 8]} />
        <meshStandardMaterial color={CAFE.pants} roughness={0.95} />
      </mesh>

      <Nameplate handle={handle} isSelf={isSelf} y={1.62 + sitY} />
    </group>
  );
}

function Nameplate({
  handle,
  isSelf,
  y,
}: {
  handle: string;
  isSelf: boolean;
  y: number;
}) {
  return (
    <Html position={[0, y, 0]} center distanceFactor={7} zIndexRange={[10, 0]}>
      <NameplateContent handle={handle} isSelf={isSelf} />
    </Html>
  );
}

function NameplateContent({
  handle,
  isSelf,
}: {
  handle: string;
  isSelf: boolean;
}) {
  const phase = useTimerStore((s) => s.phase);
  const [, setNow] = useState(0);

  // The clock text derives from Date.now(), so tick the DOM once a second.
  useEffect(() => {
    if (!isSelf || phase !== "running") return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [isSelf, phase]);

  const store = useTimerStore.getState();
  const running = isSelf && phase === "running" && store.session;
  const remaining = running ? Math.max(0, store.remainingSeconds()) : 0;
  const taskLabel = running ? store.session!.taskLabel : "";

  return (
    <div className="pointer-events-none flex flex-col items-center gap-1 whitespace-nowrap select-none">
      <div className="flex items-center gap-2 rounded-full bg-night/85 px-3 py-1 shadow-cozy">
        <span className="text-xs font-semibold text-linen/90">@{handle}</span>
        {running ? (
          <span className="font-mono text-xs font-semibold text-lamplight tabular-nums">
            {formatClock(remaining)}
          </span>
        ) : null}
      </div>
      {taskLabel ? (
        <div className="max-w-40 truncate rounded-full bg-night/60 px-2.5 py-0.5 text-[10px] text-linen/75">
          {taskLabel}
        </div>
      ) : null}
    </div>
  );
}
