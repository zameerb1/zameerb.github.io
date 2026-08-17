"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ambientEngine, type LayerId } from "./engine";

type AudioStore = {
  /** Master opt-in. Audio never starts without the user flipping this. */
  enabled: boolean;
  volumes: Record<LayerId, number>;
  toggle: () => Promise<void>;
  setVolume: (id: LayerId, volume: number) => void;
};

const DEFAULT_VOLUMES: Record<LayerId, number> = {
  hum: 0.6,
  rain: 0,
  fire: 0,
  lofi: 0.5,
};

export const useAudioStore = create<AudioStore>()(
  persist(
    (set, get) => ({
      enabled: false,
      volumes: DEFAULT_VOLUMES,

      toggle: async () => {
        const next = !get().enabled;
        set({ enabled: next });
        if (next) {
          await ambientEngine.start(get().volumes);
        } else {
          await ambientEngine.stop();
        }
      },

      setVolume: (id, volume) => {
        set({ volumes: { ...get().volumes, [id]: volume } });
        ambientEngine.setVolume(id, volume);
      },
    }),
    {
      name: "deepwell-audio",
      // Sound must be re-opted-in per visit (autoplay policy + politeness):
      // only the mix survives reloads, not the on/off switch.
      partialize: (state) => ({ volumes: state.volumes }),
    },
  ),
);
