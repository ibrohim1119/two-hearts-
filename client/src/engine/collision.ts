import * as THREE from 'three';

export interface CircleCollider {
  kind: 'circle';
  id?: string;
  x: number;
  z: number;
  radius: number;
  minY?: number;
  maxY?: number;
  active?: boolean;
}

export interface OBBCollider {
  kind: 'obb';
  id?: string;
  cx: number;
  cz: number;
  /** Half extents along local X and local Z */
  hx: number;
  hz: number;
  /** Rotation around Y axis in radians */
  rotY: number;
  minY?: number;
  maxY?: number;
  active?: boolean;
}

export type Collider = CircleCollider | OBBCollider;

/**
 * Lightweight, mobile-friendly 2.5D collision resolver for TWO HEARTS.
 * Supports circles (trees, lanterns, fountain, rocks) and oriented boxes
 * (rotated cottage walls, beds, furniture, hinged doors).
 */
export function resolveCollisions(
  pos: THREE.Vector3,
  playerRadius: number,
  colliders: Collider[],
  playerHeight = 1.65
): boolean {
  let hit = false;
  const pMinY = pos.y;
  const pMaxY = pos.y + playerHeight;

  // Two passes help players slide cleanly out of corners without snagging
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (c.active === false) continue;

      const cMinY = c.minY ?? -2;
      const cMaxY = c.maxY ?? 10;
      if (pMaxY <= cMinY || pMinY >= cMaxY) continue;

      if (c.kind === 'circle') {
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        const minDist = playerRadius + c.radius;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const push = minDist - dist;
            pos.x += (dx / dist) * push;
            pos.z += (dz / dist) * push;
          } else {
            pos.z += minDist;
          }
          hit = true;
        }
      } else {
        // Transform player center into OBB local space
        const dx = pos.x - c.cx;
        const dz = pos.z - c.cz;
        const cos = Math.cos(-c.rotY);
        const sin = Math.sin(-c.rotY);
        const lx = dx * cos - dz * sin;
        const lz = dx * sin + dz * cos;

        // Closest point on box to circle center
        const qx = Math.max(-c.hx, Math.min(c.hx, lx));
        const qz = Math.max(-c.hz, Math.min(c.hz, lz));

        const rx = lx - qx;
        const rz = lz - qz;
        const distSq = rx * rx + rz * rz;

        if (distSq < playerRadius * playerRadius) {
          let pushLx = 0;
          let pushLz = 0;
          if (distSq > 0.00001) {
            const dist = Math.sqrt(distSq);
            const push = playerRadius - dist;
            pushLx = (rx / dist) * push;
            pushLz = (rz / dist) * push;
          } else {
            // Player center is inside the box; push out along shortest axis
            const ox = c.hx - Math.abs(lx);
            const oz = c.hz - Math.abs(lz);
            if (ox < oz) {
              pushLx = (lx >= 0 ? 1 : -1) * (ox + playerRadius);
            } else {
              pushLz = (lz >= 0 ? 1 : -1) * (oz + playerRadius);
            }
          }

          // Rotate push vector back to world space
          const wCos = Math.cos(c.rotY);
          const wSin = Math.sin(c.rotY);
          pos.x += pushLx * wCos - pushLz * wSin;
          pos.z += pushLx * wSin + pushLz * wCos;
          hit = true;
        }
      }
    }
  }
  return hit;
}

/**
 * Helper to create a world-space OBB collider from a local offset inside a rotated parent group.
 */
export function makeLocalOBB(
  parentPos: { x: number; z: number },
  parentRotY: number,
  parentScale: number,
  localX: number,
  localZ: number,
  halfX: number,
  halfZ: number,
  opts?: { id?: string; minY?: number; maxY?: number; active?: boolean }
): OBBCollider {
  const cos = Math.cos(parentRotY);
  const sin = Math.sin(parentRotY);
  const sx = localX * parentScale;
  const sz = localZ * parentScale;
  return {
    kind: 'obb',
    id: opts?.id,
    cx: parentPos.x + sx * cos + sz * sin,
    cz: parentPos.z - sx * sin + sz * cos,
    hx: halfX * parentScale,
    hz: halfZ * parentScale,
    rotY: -parentRotY, // match Three.js Y-up right-handed rotation
    minY: opts?.minY ?? 0,
    maxY: opts?.maxY ?? 5,
    active: opts?.active ?? true,
  };
}

/**
 * Gentle separation so the two penguins can cuddle closely without clipping into each other.
 */
export function separatePenguins(
  localPos: THREE.Vector3,
  remotePos: THREE.Vector3,
  minDistance = 0.78
): void {
  const dy = Math.abs(localPos.y - remotePos.y);
  if (dy > 1.2) return;
  const dx = localPos.x - remotePos.x;
  const dz = localPos.z - remotePos.z;
  const distSq = dx * dx + dz * dz;
  if (distSq < minDistance * minDistance && distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
    const push = (minDistance - dist) * 0.65;
    localPos.x += (dx / dist) * push;
    localPos.z += (dz / dist) * push;
  }
}
