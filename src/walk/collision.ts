import { ROOM, type RoomZoneId } from '../data/roomLayout';

export const BODY_RADIUS = 0.24;

/** Furniture footprints: [minX, maxX, minZ, maxZ]. */
const BLOCKS: [number, number, number, number][] = [
  [-1.0, 2.2, 5.5, 7.6], // bed
  [-1.8, -1.15, 6.95, 7.6], // nightstand
  [3.62, 4.1, 2.95, 5.35], // bookshelf
  [2.3, 3.05, 3.75, 4.55], // chair
  [2.84, 3.26, 2.24, 2.66], // floor plant
  [-4.1, -3.2, 3.0, 5.2], // window seat
  [-3.35, -2.95, 2.66, 3.06], // watering pot
  [-4.1, -3.4, 7.0, 7.6], // key table
];

/** Distance the character keeps from the corner walls (counter depth). */
const COUNTER_DEPTH = 1.74;

const TERRACE_BLOCKS: [number, number, number, number][] = [
  [-0.75, 1.1, 10.75, 11.55], // sofa
  [0.35, 1.15, 9.0, 9.8], // chair
  [-0.7, 0.0, 9.55, 10.25], // table
  [-4.0, -3.35, 10.95, 11.6], // plants
  [-4.0, -3.45, 7.95, 8.45],
];

const hits = (blocks: [number, number, number, number][], x: number, z: number) =>
  blocks.some(([x0, x1, z0, z1]) => x > x0 - BODY_RADIUS && x < x1 + BODY_RADIUS && z > z0 - BODY_RADIUS && z < z1 + BODY_RADIUS);

export function isWalkable(x: number, z: number, doorOpen = false) {
  const r = BODY_RADIUS;
  if (doorOpen && z > ROOM.frontZ - r - 0.05) {
    // Through the doorway first, then anywhere on the terrace.
    if (z < ROOM.frontZ + 0.12 + r) return x > ROOM.door.x0 + 0.18 && x < ROOM.door.x1 - 0.18;
    return x > -4.1 + r && x < 1.5 - r && z < 11.8 - r && !hits(TERRACE_BLOCKS, x, z);
  }
  if (x < -ROOM.halfWidth + r || x > ROOM.halfWidth - r || z > ROOM.frontZ - r) return false;
  const fromLeftWall = (x + z - ROOM.apexZ) / Math.SQRT2;
  const fromRightWall = (-x + z - ROOM.apexZ) / Math.SQRT2;
  if (Math.min(fromLeftWall, fromRightWall) < COUNTER_DEPTH + r) return false;
  return !BLOCKS.some(([x0, x1, z0, z1]) => x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r);
}

/** Where the character stands (and faces) when a corner is picked from the rail or map. */
export const STAND_SPOTS: Record<RoomZoneId, { x: number; z: number; face: number }> = {
  meja: { x: 0, z: 1.05, face: 0 },
  jendela: { x: -2.6, z: 4.1, face: -Math.PI / 2 },
  rak: { x: 2.0, z: 3.5, face: Math.PI / 2 },
  kasur: { x: 0.5, z: 5.2, face: Math.PI },
  pintu: { x: -2.8, z: 6.4, face: Math.PI },
};

export function nearestZone(x: number, z: number): RoomZoneId {
  let best: RoomZoneId = 'meja';
  let bestDistance = Infinity;
  (Object.keys(STAND_SPOTS) as RoomZoneId[]).forEach((id) => {
    const distance = Math.hypot(STAND_SPOTS[id].x - x, STAND_SPOTS[id].z - z);
    if (distance < bestDistance) {
      best = id;
      bestDistance = distance;
    }
  });
  return best;
}
