import { TOP_COLORS, type AvatarConfig } from "@/lib/cosmetics";
import { cn } from "@/lib/utils";

/**
 * Stylized 2D front view of the bean avatar with cosmetics layered on.
 * Used in the shop; the 3D room stays the source of truth for looks.
 */
export function AvatarPreview({
  config,
  className,
}: {
  config: AvatarConfig;
  className?: string;
}) {
  const sweater = (config.top && TOP_COLORS[config.top]) || "#6f8a58";
  const skin = "#e8b48f";
  const hair = "#4a3226";

  return (
    <svg
      viewBox="0 0 100 110"
      className={cn("size-24", className)}
      aria-hidden="true"
    >
      {/* long hair sits behind the body */}
      {config.hair === "hair_long" ? (
        <path d="M30 48 q -4 34 4 40 h 32 q 8 -6 4 -40 z" fill={hair} />
      ) : null}

      {/* body */}
      <ellipse cx="50" cy="86" rx="25" ry="22" fill={sweater} />
      {/* head */}
      <circle cx="50" cy="48" r="21" fill={skin} />
      {/* default hair cap */}
      <path
        d="M29 48 a 21 21 0 0 1 42 0 q -10 -8 -21 -8 t -21 8 z"
        fill={hair}
      />

      {/* face */}
      <circle cx="43" cy="51" r="2" fill="#2f2219" />
      <circle cx="57" cy="51" r="2" fill="#2f2219" />
      <ellipse cx="39" cy="57" rx="3" ry="1.8" fill="#e39a86" opacity="0.6" />
      <ellipse cx="61" cy="57" rx="3" ry="1.8" fill="#e39a86" opacity="0.6" />
      <path
        d="M46 58 q 4 3 8 0"
        stroke="#2f2219"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />

      {/* hair extras */}
      {config.hair === "hair_bun" ? (
        <circle cx="50" cy="24" r="7" fill={hair} />
      ) : null}
      {config.hair === "hair_curls" ? (
        <g fill={hair}>
          <circle cx="40" cy="30" r="7" />
          <circle cx="50" cy="27" r="7.5" />
          <circle cx="60" cy="30" r="7" />
        </g>
      ) : null}

      {/* hats */}
      {config.hat === "hat_beanie_moss" ? (
        <g>
          <path d="M30 40 a 21 15 0 0 1 40 0 z" fill="#6f8a58" />
          <rect x="29" y="38" width="42" height="6" rx="3" fill="#5c7248" />
        </g>
      ) : null}
      {config.hat === "hat_cap_honey" ? (
        <g>
          <path d="M30 42 a 21 16 0 0 1 40 0 z" fill="#c9903f" />
          <ellipse cx="68" cy="42" rx="12" ry="3.5" fill="#a86c10" />
        </g>
      ) : null}
      {config.hat === "hat_beret_clay" ? (
        <g>
          <ellipse cx="53" cy="34" rx="21" ry="9" fill="#b64c31" />
          <rect x="52" y="22" width="2.5" height="6" rx="1" fill="#8a3a26" />
        </g>
      ) : null}
      {config.hat === "hat_crown" ? (
        <g fill="#e9a23b">
          <path d="M38 32 l 4 -10 5 7 3 -9 3 9 5 -7 4 10 z" />
          <rect x="38" y="30" width="24" height="5" rx="1.5" />
        </g>
      ) : null}

      {/* desk item beside the bean */}
      {config.desk === "desk_mug_moss" ? (
        <g>
          <rect x="80" y="88" width="12" height="14" rx="3" fill="#6f8a58" />
          <path
            d="M92 92 a 4 4 0 0 1 0 7"
            stroke="#6f8a58"
            strokeWidth="2.5"
            fill="none"
          />
        </g>
      ) : null}
      {config.desk === "desk_mug_gold" ? (
        <g>
          <rect x="80" y="88" width="12" height="14" rx="3" fill="#e9a23b" />
          <path
            d="M92 92 a 4 4 0 0 1 0 7"
            stroke="#e9a23b"
            strokeWidth="2.5"
            fill="none"
          />
        </g>
      ) : null}
      {config.desk === "desk_succulent" ? (
        <g>
          <path d="M81 94 h 12 l -2 9 h -8 z" fill="#a85f41" />
          <circle cx="87" cy="89" r="6" fill="#6f8a58" />
        </g>
      ) : null}
    </svg>
  );
}
