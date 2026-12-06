import * as THREE from 'three';

/** Single source of truth for where the cassette, player and album sit on the desk. */
export const COUNTER_Y = 0.93;

export const CASSETTE = { width: 0.4, depth: 0.256, height: 0.052 };
export const CASSETTE_REST_Y = COUNTER_Y + CASSETTE.height / 2 + 0.002;
export const CASSETTE_DRAG_Y = 1.17;
/** Stacked in a column directly to the left of the open album. */
export const CASSETTE_HOMES: { position: THREE.Vector3; yaw: number }[] = [
  { position: new THREE.Vector3(-0.82, CASSETTE_REST_Y, -0.2), yaw: 0.05 },
  { position: new THREE.Vector3(-0.84, CASSETTE_REST_Y, 0.2), yaw: -0.04 },
  { position: new THREE.Vector3(-0.81, CASSETTE_REST_Y, 0.6), yaw: 0.03 },
];

export const PLAYER_Z = -1.06;
/** Centre of the cassette slot on the player's front face (world space). */
export const SLOT = new THREE.Vector3(0, COUNTER_Y + 0.078, PLAYER_Z + 0.56);

export const ALBUM_POSITION: [number, number, number] = [0.01, COUNTER_Y, 0.22];
