/**
 * Avatar customization display helpers. The shape types + sanitizer live
 * in the wire protocol (shared with the room server); the database trigger
 * `validate_avatar_config` is the authority on ownership.
 */

export {
  AVATAR_SLOTS,
  parseAvatarConfig,
  type AvatarConfig,
  type AvatarSlot,
} from "@/lib/room/protocol";

export const SLOT_LABELS: Record<"hat" | "hair" | "top" | "desk", string> = {
  hat: "Hats",
  hair: "Hair",
  top: "Sweaters",
  desk: "Desk",
};

/** Sweater hex per top cosmetic (render + shop swatches). */
export const TOP_COLORS: Record<string, string> = {
  top_honey: "#c9903f",
  top_plum: "#7a6a8a",
  top_sky: "#5f7d8a",
};
