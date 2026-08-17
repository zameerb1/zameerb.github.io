import { cn } from "@/lib/utils";

type WellMarkProps = {
  /** 0..1 — how much of the crema ring is filled. */
  progress?: number;
  className?: string;
  /** Show the rising steam wisps (decorative, hidden under reduced motion). */
  steam?: boolean;
};

/**
 * The Deepwell mark: a coffee mug seen from above, its crema ring doubling
 * as a timer dial. Reused everywhere the product shows progress.
 */
export function WellMark({
  progress = 0.68,
  className,
  steam = false,
}: WellMarkProps) {
  const clamped = Math.min(1, Math.max(0, progress));
  const r = 34;
  const circumference = 2 * Math.PI * r;

  return (
    <svg
      viewBox="0 0 100 100"
      className={cn("size-10", className)}
      aria-hidden="true"
    >
      {/* saucer */}
      <circle cx="50" cy="50" r="48" className="fill-parchment" />
      {/* handle */}
      <circle
        cx="88"
        cy="50"
        r="9"
        className="fill-none stroke-espresso"
        strokeWidth="5"
      />
      {/* mug body */}
      <circle cx="50" cy="50" r="40" className="fill-espresso" />
      {/* coffee surface */}
      <circle cx="50" cy="50" r="30" className="fill-night-soft" />
      {/* crema ring = timer dial */}
      <circle
        cx="50"
        cy="50"
        r={r}
        className="fill-none stroke-honey"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - clamped)}
        transform="rotate(-90 50 50)"
      />
      {/* highlight glint on the coffee */}
      <ellipse
        cx="41"
        cy="42"
        rx="7"
        ry="4"
        className="fill-lamplight/25"
        transform="rotate(-24 41 42)"
      />
      {steam ? (
        <g
          className="stroke-cocoa-mild/70 motion-reduce:hidden"
          fill="none"
          strokeWidth="2.5"
          strokeLinecap="round"
        >
          <path d="M42 30 c 3 -6 -3 -10 0 -16" className="animate-steam" />
          <path
            d="M58 32 c 3 -6 -3 -10 0 -16"
            className="animate-steam [animation-delay:1.1s]"
          />
        </g>
      ) : null}
    </svg>
  );
}
