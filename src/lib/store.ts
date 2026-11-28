"use client";

import { useSyncExternalStore } from "react";

/** Mini store global (sans dépendance) : état d'intro partagé entre préchargeur et hero. */
type State = { introDone: boolean; animReady: boolean; menuOpen: boolean; contactPrefill: string };

let state: State = { introDone: false, animReady: false, menuOpen: false, contactPrefill: "" };
const listeners = new Set<() => void>();

export const appStore = {
  get: () => state,
  set(partial: Partial<State>) {
    state = { ...state, ...partial };
    listeners.forEach((l) => l());
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

const serverState: State = { introDone: false, animReady: false, menuOpen: false, contactPrefill: "" };

export function useAppStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(
    appStore.subscribe,
    () => selector(appStore.get()),
    () => selector(serverState),
  );
}
