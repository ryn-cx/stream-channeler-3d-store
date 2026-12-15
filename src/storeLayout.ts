// TODO: Validate
import * as THREE from "three"
import { type StoreTitle, shelfGenres, spineSpan } from "./caseTexture"

export type Slot = { position: THREE.Vector3; facing: THREE.Vector3 }

export type ShelfRun = {
  levels: Slot[][]
  order: Slot[]
  fill: Slot[]
  readsAlongFill: boolean
  aisle: number | null
  side: "left" | "right"
  unit: number | null
  endcap: "front" | "back" | null
}

export type DoorLeaf = {
  group: THREE.Group
  swing: number
  open: boolean
  collider: THREE.Box3
}

export type AisleSign = {
  left: string[]
  right: string[]
  near: THREE.Mesh
  far: THREE.Mesh
  group: THREE.Group
  anchor: THREE.Vector3
  dirty: boolean
}

// TODO: Validate
/**
 * Return a vector with each axis randomly between -0.5 and 0.5, used to tilt
 * and nudge counter cases.
 *
 * TODO: Warning: This docstring was AI generated.
 */
export const randomOffset = () =>
  new THREE.Vector3(
    Math.random() - 0.5,
    Math.random() - 0.5,
    Math.random() - 0.5,
  )

// TODO: Validate
/**
 * Return a vector with each axis between -0.5 and 0.5 derived from a hash of
 * the seed, so a title's case always gets the same tilt and nudge.
 *
 * TODO: Warning: This docstring was AI generated.
 */
export const seededOffset = (seed: string) => {
  let hash = 2166136261
  for (let index = 0; index < seed.length; index++) {
    hash ^= seed.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  // TODO: Validate
  /**
   * Return one axis value between -0.5 and 0.5 from ten bits of the hash
   * starting at the given shift.
   *
   * TODO: Warning: This docstring was AI generated.
   */
  const axis = (shift: number) => ((hash >>> shift) & 1023) / 1023 - 0.5
  return new THREE.Vector3(axis(0), axis(10), axis(20))
}

// TODO: Validate
/**
 * Return how many cases fit side by side in one shelf bay, which depends on the
 * case format and width when spines face out in condensed mode.
 *
 * TODO: Warning: This docstring was AI generated.
 */
export const baySlots = (
  condensed: boolean,
  format: number,
  widerCases: boolean,
) =>
  condensed
    ? Math.round(
        1.72 /
          ((format === 3
            ? 0.09
            : format === 1 || widerCases
              ? 0.028
              : format === 2
                ? (0.015 * 0.168) / 0.135
                : 0.015) +
            0.0064),
      )
    : 10

// TODO: Validate
/**
 * Return the number of shelf slots the store needs to hold every title in its
 * allowed genres, rounding each genre up to whole columns and adding one spare
 * gondola side.
 *
 * TODO: Warning: This docstring was AI generated.
 */
export const shelfSlots = (
  titles: StoreTitle[],
  allowed: Set<string> | null,
  bay: number,
) => {
  const counts = new Map<string, number>()
  for (const title of titles) {
    const genreNames = shelfGenres(title, allowed)
    if (genreNames.length === 0 && title.genres.length > 0) continue
    for (const genre of genreNames.length ? genreNames : ["_Unknown"]) {
      counts.set(genre, (counts.get(genre) ?? 0) + 1)
    }
  }
  const shelved = [...counts.values()].reduce(
    (total, count) => total + Math.ceil(count / 6) * 6,
    0,
  )
  return (1 + Math.ceil(shelved / (30 * bay))) * 30 * bay
}

// TODO: Validate
/**
 * Return a box geometry for a video case whose UVs map each face onto its
 * region of the shared case texture, including the spine.
 *
 * TODO: Warning: This docstring was AI generated.
 */
export const buildCaseGeometry = (
  width = 0.135,
  height = 0.19,
  depth = 0.015,
) => {
  const geometry = new THREE.BoxGeometry(width, height, depth)
  const span = spineSpan(depth / height)
  const leftEdge = { x: 168 / 256, y: 0.125, w: span / 256, h: 224 / 256 }
  const rightEdge = {
    x: (168 + span) / 256,
    y: 0.125,
    w: (88 - span) / 256,
    h: 224 / 256,
  }
  const top = { x: 0, y: 16 / 256, w: 168 / 256, h: 16 / 256 }
  const bottom = { x: 0, y: 0, w: 168 / 256, h: 16 / 256 }
  const front = { x: 0, y: 0.125, w: 168 / 256, h: 224 / 256 }
  const rects = [rightEdge, leftEdge, top, bottom, front, front]
  const uv = geometry.attributes.uv
  for (let face = 0; face < 6; face++) {
    const rect = rects[face]
    for (let corner = 0; corner < 4; corner++) {
      const index = face * 4 + corner
      uv.setXY(
        index,
        rect.x + uv.getX(index) * rect.w,
        rect.y + uv.getY(index) * rect.h,
      )
    }
  }
  uv.needsUpdate = true
  return geometry
}

// TODO: Validate
/**
 * Return a run's slots ordered column by column from bottom shelf to top,
 * starting from the near or far end.
 *
 * TODO: Warning: This docstring was AI generated.
 */
export const buildRunOrder = (rows: Slot[][], fromFar = false) => {
  const order: Slot[] = []
  const columns = rows[0].length
  for (let step = 0; step < columns; step++) {
    const column = fromFar ? step : columns - 1 - step
    for (let row = rows.length - 1; row >= 0; row--) {
      order.push(rows[row][column])
    }
  }
  return order
}
