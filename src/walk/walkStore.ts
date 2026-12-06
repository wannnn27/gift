import * as THREE from 'three';
import { useSyncExternalStore } from 'react';

export type Interactable = {
  node: THREE.Object3D;
  label: string;
  disabled: boolean;
  activate?: () => void;
};

/** Every prop the character can reach. Hotspots register themselves here. */
export const interactables = new Set<Interactable>();

/** Input shared between the on-screen controls and the 3D scene. */
export const walkInput = { x: 0, y: 0, interact: 0, cycle: 0 };

let prompt: { label: string; choices: number } | null = null;
const listeners = new Set<() => void>();

export function setPrompt(label: string | null, choices = 0) {
  if ((prompt?.label ?? null) === label && (prompt?.choices ?? 0) === choices) return;
  prompt = label ? { label, choices } : null;
  listeners.forEach((listener) => listener());
}

export function useWalkPrompt() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => prompt
  );
}

/** Where the player's character is, so other characters can notice her. */
export const playerState = { x: 0, z: 0, face: 0, active: false };

/** Shared signals between the chat window, Kiko and the player's character. */
export const buddyBus = {
  chatOpen: false,
  /** Kiko keeps talking (mouth + nods) until this timestamp (ms). */
  speakUntil: 0,
  follow: false,
  highFive: 0,
  /** Bumped by the chat so Kiko can react with a short bubble. */
  cheer: 0,
};
