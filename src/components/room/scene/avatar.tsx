"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import type { Group, Mesh } from "three";
import { CAFE, type Seat } from "./palette";
import { formatClock } from "@/lib/time";
import { TOP_COLORS } from "@/lib/cosmetics";
import { useTaskStore } from "@/lib/tasks/store";
import { useTimerStore } from "@/lib/timer/store";
import type { AvatarConfig, WireSession } from "@/lib/room/protocol";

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

// Until cosmetics land in M5, remote players get stable looks from a hash
// of their user id.
const SWEATERS = ["#6f8a58", "#b66a4a", "#c9903f", "#7a6a8a", "#5f7d8a"];
const SKINS = ["#e8b48f", "#c98d5f", "#a8714a", "#f0c8a8"];
const HAIRS = ["#4a3226", "#2a2a2e", "#8a5a3b", "#6e6259"];

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

type AvatarProps = {
  seat: Seat;
  handle: string;
  /** Stable id used to pick colors (user id). */
  colorSeed: string;
  /** The local player reads the live timer store for its nameplate. */
  isSelf?: boolean;
  /** Remote players' relayed session (ignored when isSelf). */
  session?: WireSession | null;
  /** Equipped cosmetics (already sanitized). */
  config?: AvatarConfig;
};

/**
 * Chunky "bean" avatar seated at a station: capsule body, round head,
 * arms resting toward the desk. Motion is a gentle procedural breath +
 * typing bob — no animation system, per the brief.
 */
export function Avatar({
  seat,
  handle,
  colorSeed,
  isSelf = false,
  session = null,
  config = {},
}: AvatarProps) {
  const torso = useRef<Mesh>(null);
  const arms = useRef<Group>(null);
  const reduced = usePrefersReducedMotion();

  const sitY = seat.bar ? 0.13 : 0;
  const hash = hashString(colorSeed);
  const sweater =
    (config.top && TOP_COLORS[config.top]) ?? SWEATERS[hash % SWEATERS.length]!;
  const skin = SKINS[Math.floor(hash / 7) % SKINS.length]!;
  const hair = HAIRS[Math.floor(hash / 13) % HAIRS.length]!;
  const headY = 1.18 + sitY;
  // De-sync the idle motion so a full room doesn't breathe in unison.
  const motionOffset = (hash % 100) / 16;

  useFrame(({ clock }) => {
    if (reduced) return;
    const t = clock.elapsedTime + motionOffset;
    if (torso.current) {
      torso.current.scale.y = 1 + Math.sin(t * 1.7) * 0.018;
    }
    if (arms.current) {
      const typing = isSelf
        ? useTimerStore.getState().phase === "running"
        : session !== null;
      arms.current.position.y = typing ? Math.sin(t * 8.5) * 0.008 : 0;
    }
  });

  return (
    <group position={seat.position} rotation-y={seat.rotationY}>
      {/* torso */}
      <mesh ref={torso} position={[0, 0.82 + sitY, 0]} castShadow>
        <capsuleGeometry args={[0.21, 0.2, 6, 12]} />
        <meshStandardMaterial color={sweater} roughness={0.95} />
      </mesh>
      {/* head */}
      <mesh position={[0, 1.18 + sitY, 0]} castShadow>
        <sphereGeometry args={[0.175, 20, 16]} />
        <meshStandardMaterial color={skin} roughness={0.9} />
      </mesh>
      {/* hair cap */}
      <mesh position={[0, 1.26 + sitY, 0.03]} scale={[1, 0.72, 1]}>
        <sphereGeometry args={[0.175, 20, 16]} />
        <meshStandardMaterial color={hair} roughness={0.95} />
      </mesh>
      {/* arms reaching the desk */}
      <group ref={arms}>
        <mesh
          position={[-0.17, 0.88 + sitY, -0.16]}
          rotation-x={-1.15}
          castShadow
        >
          <capsuleGeometry args={[0.05, 0.2, 4, 8]} />
          <meshStandardMaterial color={sweater} roughness={0.95} />
        </mesh>
        <mesh
          position={[0.17, 0.88 + sitY, -0.16]}
          rotation-x={-1.15}
          castShadow
        >
          <capsuleGeometry args={[0.05, 0.2, 4, 8]} />
          <meshStandardMaterial color={sweater} roughness={0.95} />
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

      {config.hat ? <Hat slug={config.hat} headY={headY} /> : null}
      {config.hair ? (
        <HairExtra slug={config.hair} headY={headY} color={hair} />
      ) : null}
      {config.desk ? <DeskItem slug={config.desk} seat={seat} /> : null}

      <Html
        position={[0, 1.62 + sitY, 0]}
        center
        distanceFactor={7}
        zIndexRange={[10, 0]}
      >
        <NameplateContent handle={handle} isSelf={isSelf} session={session} />
      </Html>
    </group>
  );
}

function Hat({ slug, headY }: { slug: string; headY: number }) {
  if (slug === "hat_beanie_moss") {
    return (
      <group>
        <mesh position={[0, headY + 0.08, 0]} scale={[1.06, 0.72, 1.06]}>
          <sphereGeometry args={[0.175, 20, 16]} />
          <meshStandardMaterial color="#6f8a58" roughness={0.95} />
        </mesh>
        <mesh position={[0, headY + 0.03, 0]}>
          <cylinderGeometry args={[0.185, 0.185, 0.05, 20]} />
          <meshStandardMaterial color="#5c7248" roughness={0.95} />
        </mesh>
      </group>
    );
  }
  if (slug === "hat_cap_honey") {
    return (
      <group>
        <mesh position={[0, headY + 0.09, 0]} scale={[1.04, 0.6, 1.04]}>
          <sphereGeometry args={[0.175, 20, 16]} />
          <meshStandardMaterial color="#c9903f" roughness={0.95} />
        </mesh>
        <mesh position={[0, headY + 0.05, -0.16]} scale={[0.26, 0.02, 0.2]}>
          <cylinderGeometry args={[1, 1, 1, 16]} />
          <meshStandardMaterial color="#a86c10" roughness={0.95} />
        </mesh>
      </group>
    );
  }
  if (slug === "hat_beret_clay") {
    return (
      <group>
        <mesh position={[0.04, headY + 0.1, 0]} scale={[1.18, 0.42, 1.18]}>
          <sphereGeometry args={[0.175, 20, 16]} />
          <meshStandardMaterial color="#b64c31" roughness={0.95} />
        </mesh>
        <mesh position={[0.04, headY + 0.18, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.05, 8]} />
          <meshStandardMaterial color="#8a3a26" roughness={0.95} />
        </mesh>
      </group>
    );
  }
  if (slug === "hat_crown") {
    return (
      <group position={[0, headY + 0.16, 0]}>
        <mesh>
          <cylinderGeometry args={[0.105, 0.115, 0.07, 12]} />
          <meshStandardMaterial
            color="#e9a23b"
            emissive="#e9a23b"
            emissiveIntensity={0.25}
            roughness={0.5}
            metalness={0.4}
          />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh
            key={i}
            position={[
              Math.cos((i / 4) * Math.PI * 2) * 0.09,
              0.06,
              Math.sin((i / 4) * Math.PI * 2) * 0.09,
            ]}
          >
            <coneGeometry args={[0.02, 0.05, 6]} />
            <meshStandardMaterial
              color="#e9a23b"
              emissive="#e9a23b"
              emissiveIntensity={0.25}
              roughness={0.5}
              metalness={0.4}
            />
          </mesh>
        ))}
      </group>
    );
  }
  return null;
}

function HairExtra({
  slug,
  headY,
  color,
}: {
  slug: string;
  headY: number;
  color: string;
}) {
  if (slug === "hair_bun") {
    return (
      <mesh position={[0, headY + 0.19, 0.05]}>
        <sphereGeometry args={[0.07, 12, 10]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
    );
  }
  if (slug === "hair_long") {
    return (
      <mesh position={[0, headY - 0.06, 0.13]} scale={[1, 1.4, 0.55]}>
        <sphereGeometry args={[0.14, 14, 12]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
    );
  }
  if (slug === "hair_curls") {
    return (
      <group>
        {[-0.09, 0, 0.09].map((x) => (
          <mesh key={x} position={[x, headY + 0.13, 0.02]}>
            <sphereGeometry args={[0.075, 10, 8]} />
            <meshStandardMaterial color={color} roughness={0.95} />
          </mesh>
        ))}
      </group>
    );
  }
  return null;
}

function DeskItem({ slug, seat }: { slug: string; seat: Seat }) {
  // Desk surface height differs between desks and the window bar.
  const y = seat.bar ? 1.02 : 0.77;
  const z = seat.bar ? -0.42 : -0.62;

  if (slug === "desk_mug_moss") {
    return (
      <mesh position={[-0.18, y + 0.05, z]}>
        <cylinderGeometry args={[0.05, 0.05, 0.1, 12]} />
        <meshStandardMaterial color="#6f8a58" roughness={0.9} />
      </mesh>
    );
  }
  if (slug === "desk_mug_gold") {
    return (
      <mesh position={[-0.18, y + 0.05, z]}>
        <cylinderGeometry args={[0.05, 0.05, 0.1, 12]} />
        <meshStandardMaterial
          color="#e9a23b"
          emissive="#e9a23b"
          emissiveIntensity={0.3}
          roughness={0.4}
          metalness={0.5}
        />
      </mesh>
    );
  }
  if (slug === "desk_succulent") {
    return (
      <group position={[-0.2, y, z]}>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.045, 0.038, 0.06, 10]} />
          <meshStandardMaterial color="#a85f41" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.09, 0]}>
          <icosahedronGeometry args={[0.045, 0]} />
          <meshStandardMaterial color="#6f8a58" roughness={0.95} />
        </mesh>
      </group>
    );
  }
  return null;
}

function NameplateContent({
  handle,
  isSelf,
  session,
}: {
  handle: string;
  isSelf: boolean;
  session: WireSession | null;
}) {
  const phase = useTimerStore((s) => s.phase);
  const [, setNow] = useState(0);

  const selfRunning = isSelf && phase === "running";
  const hasClock = selfRunning || (!isSelf && session !== null);

  // The clock text derives from Date.now(), so tick the DOM once a second.
  useEffect(() => {
    if (!hasClock) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [hasClock]);

  const store = useTimerStore.getState();
  const selfTasks = useTaskStore((s) => s.items);
  let remaining = 0;
  let taskLabel = "";
  let tasksDone = 0;
  let tasksTotal = 0;

  if (selfRunning && store.session) {
    remaining = Math.max(0, store.remainingSeconds());
    taskLabel = store.session.taskLabel;
    tasksDone = selfTasks.filter((t) => t.done).length;
    tasksTotal = selfTasks.length;
  } else if (!isSelf && session) {
    const endMs = Date.parse(session.startedAt) + session.plannedSeconds * 1000;
    remaining = Math.max(0, (endMs - store.serverNowMs()) / 1000);
    taskLabel = session.taskLabel;
    tasksDone = session.tasksDone ?? 0;
    tasksTotal = session.tasksTotal ?? 0;
  }

  return (
    <div className="pointer-events-none flex flex-col items-center gap-1 whitespace-nowrap select-none">
      <div className="flex items-center gap-2 rounded-full bg-night/85 px-3 py-1 shadow-cozy">
        <span className="text-xs font-semibold text-linen/90">@{handle}</span>
        {hasClock ? (
          <span className="font-mono text-xs font-semibold text-lamplight tabular-nums">
            {formatClock(remaining)}
          </span>
        ) : null}
      </div>
      {taskLabel || tasksTotal > 0 ? (
        <div className="flex max-w-44 items-center gap-1.5 rounded-full bg-night/60 px-2.5 py-0.5 text-[10px] text-linen/75">
          {taskLabel ? <span className="truncate">{taskLabel}</span> : null}
          {tasksTotal > 0 ? (
            <span className="shrink-0 font-semibold text-moss">
              {tasksDone}/{tasksTotal}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
