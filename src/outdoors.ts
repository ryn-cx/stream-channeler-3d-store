// TODO: Validate
import * as THREE from "three"
import { CarGenerator } from "three/addons/generators/city/CarGenerator.js"
import { SidewalkGenerator } from "three/addons/generators/city/SidewalkGenerator.js"
import { StreetlightGenerator } from "three/addons/generators/city/StreetlightGenerator.js"
import { StreetTreeGenerator } from "three/addons/generators/city/StreetTreeGenerator.js"
import { ForestGenerator } from "three/addons/generators/ForestGenerator.js"
import { TerrainGenerator } from "three/addons/generators/TerrainGenerator.js"
import {
  color,
  lights,
  mix,
  mx_noise_float,
  positionLocal,
  vec3,
} from "three/tsl"
import {
  createGlowTexture,
  createGrassTexture,
  createLotTexture,
} from "./caseTexture"
import { type ParkedCar, ParkingLot } from "./parkingLot"
import { Rain } from "./rain"
import { randomOffset } from "./storeLayout"

// TODO: Validate
/**
 * Everything outside the store: the night sky, the parking lot with its parked
 * cars, sidewalk, street trees and lamps, the rain, and the forested terrain
 * around it. Outdoor materials are lit only by the sky and moon lights.
 *
 * TODO: Warning: This docstring was AI generated.
 */
export class Outdoors {
  readonly rain: Rain
  readonly parkingLot: ParkingLot
  private outdoorLights: THREE.Light[]
  private dressed = new WeakSet<THREE.Material>()
  private sidewalk: SidewalkGenerator
  private trees: StreetTreeGenerator
  private forest: ForestGenerator
  private terrain: TerrainGenerator
  private lamps: StreetlightGenerator
  private poolMaterial: THREE.MeshBasicMaterial

  // TODO: Validate
  /**
   * Build the outdoor lot around a store of the given size and add it to the
   * scene. Instanced pieces go through the store's buildInstanced so the store
   * disposes them, and labelNew tags new objects for the compile progress.
   *
   * TODO: Warning: This docstring was AI generated.
   */
  constructor(
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    {
      width,
      depth,
      tvRoomDepth,
      askew,
    }: { width: number; depth: number; tvRoomDepth: number; askew: number },
    outdoorLights: THREE.Light[],
    buildInstanced: (
      geometry: THREE.BufferGeometry,
      material: THREE.Material,
      placements: THREE.Matrix4[],
    ) => THREE.InstancedMesh,
    labelNew: (label: string) => void,
  ) {
    this.outdoorLights = outdoorLights
    const lotUnits = Math.max(
      1,
      Math.round(width / 19.9),
      Math.ceil((width + 2 * tvRoomDepth) / 19.9),
    )
    const lotWidth = lotUnits * 19.9
    const parked: ParkedCar[] = []
    this.rain = new Rain(
      scene,
      Math.max(width, lotWidth),
      depth + 50,
      25,
      width / 2,
      depth / 2,
    )

    labelNew("Rain")
    const domeMaterial = new THREE.MeshBasicMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    })
    const skyDirection = positionLocal.normalize()
    const clusters = mx_noise_float(
      skyDirection.mul(3.2).add(vec3(13.7, 5.1, 21.3)),
    )
    const speckle = mx_noise_float(skyDirection.mul(210))
    const starfield = clusters
      .abs()
      .pow(1 / 0.2)
      .abs()
      .add(speckle)
      .abs()
      .pow(1 / 0.042)
      .abs()
      .clamp(0, 1)
    const horizon = skyDirection.y.mul(0.5).add(0.5)
    domeMaterial.colorNode = mix(color(0x22324c), color(0x03040c), horizon).add(
      color(0xeaf1ff).mul(starfield),
    )
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(360, 64, 40),
      domeMaterial,
    )
    dome.position.set(0, -12, depth / 2 + 20)
    dome.renderOrder = -1
    scene.add(dome)

    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(lotWidth + 60, 84),
      new THREE.MeshBasicMaterial({ color: 0x101016, fog: false }),
    )
    apron.position.set(0, -0.12, depth / 2 + 42)
    apron.rotation.x = -Math.PI / 2
    scene.add(apron)

    this.sidewalk = new SidewalkGenerator({
      width: Math.max(width, lotWidth),
      depth: 2.3,
      height: 0.15,
      radius: 0.6,
    })
    const walk = this.sidewalk.build([
      new THREE.Matrix4().makeTranslation(0, -0.12, depth / 2 + 1.15),
    ])
    this.dressOutdoors(walk)
    scene.add(walk)

    const nearBays = createLotTexture(false)
    nearBays.repeat.set(lotWidth / 2.6, 1)
    const nearLot = new THREE.Mesh(
      new THREE.PlaneGeometry(lotWidth, 5.2),
      new THREE.MeshBasicMaterial({ map: nearBays, fog: false }),
    )
    nearLot.position.set(0, -0.1, depth / 2 + 4.9)
    nearLot.rotation.x = -Math.PI / 2
    scene.add(nearLot)

    for (let spot = 0; spot < Math.floor(lotWidth / 2.6); spot++) {
      if (Math.random() < 0.5) continue
      parked.push({
        x: -lotWidth / 2 + 2.6 * (spot + 0.5),
        z: depth / 2 + 4.9,
        turn: Math.random() < 0.7 ? Math.PI : 0,
        spin: randomOffset(),
        drift: randomOffset(),
        lit: Math.random() < 0.1,
        color:
          Math.random() < 0.15
            ? CarGenerator.taxiColor
            : [0x9aa3ad, 0x2f3a4a, 0x7d2b2b, 0xd7d9dc, 0x1d2126, 0x35543f][
                Math.floor(Math.random() * 6)
              ],
      })
    }

    const farBays = createLotTexture(true)
    farBays.repeat.set(1, 13)
    const farBayMaterial = new THREE.MeshBasicMaterial({
      map: farBays,
      fog: false,
    })
    const farBayGeometry = new THREE.PlaneGeometry(5.2, 34)
    const grassTexture = createGrassTexture()
    grassTexture.repeat.set(1.5, 17)
    const grassMaterial = new THREE.MeshBasicMaterial({
      map: grassTexture,
      fog: false,
    })
    const islandGeometry = new THREE.PlaneGeometry(3, 34)
    const islandXs: number[] = []
    let cursor = -lotWidth / 2
    const bayPlacements: THREE.Matrix4[] = []
    const grassPlacements: THREE.Matrix4[] = []
    for (let unit = 0; unit < lotUnits; unit++) {
      for (const [kind, span] of [
        ["bay", 5.2],
        ["aisle", 6.5],
        ["bay", 5.2],
        ["grass", 3],
      ] as const) {
        const x = cursor + span / 2
        cursor += span
        if (kind === "aisle") continue
        ;(kind === "bay" ? bayPlacements : grassPlacements).push(
          new THREE.Matrix4()
            .makeRotationX(-Math.PI / 2)
            .setPosition(x, kind === "bay" ? -0.1 : -0.06, depth / 2 + 31),
        )
        if (kind === "grass") islandXs.push(x)
        if (kind !== "bay") continue
        for (let stall = 0; stall < 12; stall++) {
          if (Math.random() < 0.55) continue
          parked.push({
            x,
            z: depth / 2 + 15.3 + stall * 2.6,
            turn: (Math.random() < 0.5 ? 1 : -1) * (Math.PI / 2),
            spin: randomOffset(),
            drift: randomOffset(),
            lit: Math.random() < 0.1,
            color:
              Math.random() < 0.12
                ? CarGenerator.taxiColor
                : [0x9aa3ad, 0x2f3a4a, 0x7d2b2b, 0xd7d9dc, 0x1d2126, 0x35543f][
                    Math.floor(Math.random() * 6)
                  ],
          })
        }
      }
    }

    for (const [geometry, material, placements] of [
      [farBayGeometry, farBayMaterial, bayPlacements],
      [islandGeometry, grassMaterial, grassPlacements],
    ] as const) {
      buildInstanced(geometry, material, placements)
    }

    this.poolMaterial = new THREE.MeshBasicMaterial({
      map: createGlowTexture(),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.25,
      fog: false,
    })
    const poolMaterial = this.poolMaterial
    const treePlacements: THREE.Matrix4[] = []
    const lampPlacements: THREE.Matrix4[] = []
    for (const islandX of islandXs) {
      for (let spot = 0; spot < 9; spot++) {
        const z = depth / 2 + 16 + spot * 3.75
        if (spot % 2 === 0) {
          treePlacements.push(
            new THREE.Matrix4()
              .makeRotationY(Math.random() * Math.PI * 2)
              .setPosition(islandX, -0.06, z),
          )
        } else {
          for (const turn of [Math.PI / 2, -Math.PI / 2]) {
            lampPlacements.push(
              new THREE.Matrix4()
                .makeRotationY(turn)
                .setPosition(islandX, -0.06, z),
            )
          }
        }
      }
    }

    this.parkingLot = new ParkingLot(scene, camera, parked, askew, (group) =>
      this.dressOutdoors(group),
    )

    this.terrain = new TerrainGenerator({
      seed: Math.floor(Math.random() * 1000),
      size: 900,
      segments: 256,
      heightScale: 34,
      frequency: 0.004,
      talusPasses: 8,
    })
    const ground = this.terrain.build()
    this.levelTerrain(
      this.terrain,
      lotWidth / 2 + 42,
      -depth / 2 - 30,
      depth / 2 + 95,
      90,
    )
    ground.position.y = -0.2
    this.dressOutdoors(ground)
    scene.add(ground)

    this.forest = new ForestGenerator({
      seed: Math.floor(Math.random() * 1000),
      count: 42000,
      altitudeMin: 0.02,
      altitudeMax: 1,
      minSlope: 0,
      densityFrequency: 0.02,
      from: 190,
      to: 380,
    })
    const woodland = this.forest.build(this.terrain)
    woodland.position.y = -0.2
    this.dressOutdoors(woodland)
    scene.add(woodland)

    this.trees = new StreetTreeGenerator()
    const grove = this.trees.build(treePlacements)
    this.dressOutdoors(grove)
    scene.add(grove)

    this.lamps = new StreetlightGenerator({ height: 5.6, reach: 1.8 })
    const posts = this.lamps.build(lampPlacements)
    this.dressOutdoors(posts)
    scene.add(posts)

    const poolGeometry = new THREE.CircleGeometry(2.6, 24)
    const lampHead = new THREE.Vector3(
      0,
      this.lamps.parameters.height,
      this.lamps.parameters.reach,
    )
    const poolPlacements = lampPlacements.map((placement) => {
      const lamp = lampHead.clone().applyMatrix4(placement)
      return new THREE.Matrix4()
        .makeRotationX(-Math.PI / 2)
        .setPosition(lamp.x, -0.08, lamp.z)
    })
    buildInstanced(poolGeometry, poolMaterial, poolPlacements)
  }

  // TODO: Validate
  /**
   * Thin out the forest around the camera position.
   *
   * TODO: Warning: This docstring was AI generated.
   */
  setCameraPosition(position: THREE.Vector3) {
    this.forest.setCameraPosition(position)
  }

  // TODO: Validate
  setPoolLightLevel(level: number) {
    this.poolMaterial.opacity = level * 0.25
  }

  // TODO: Validate
  /**
   * Advance the rain and the Deala cutouts by one frame.
   *
   * TODO: Warning: This docstring was AI generated.
   */
  animate(delta: number) {
    this.rain.fallRain(delta)
    this.parkingLot.animateDeala(delta)
  }

  // TODO: Validate
  /**
   * Flatten the terrain around the store and lot, blending back to the original
   * heights over the blend distance, and recompute its normals and height
   * range.
   *
   * TODO: Warning: This docstring was AI generated.
   */
  private levelTerrain(
    terrain: TerrainGenerator,
    clearX: number,
    clearBack: number,
    clearFront: number,
    blend: number,
  ) {
    const { heights, gridSize: grid, geometry, minY: base } = terrain
    if (!heights || !grid || !geometry || base === undefined) return
    const segments = grid - 1
    const size = terrain.parameters.size
    const half = size / 2
    const cellSize = size / segments

    for (let indexZ = 0; indexZ < grid; indexZ++) {
      const worldZ = (indexZ / segments) * size - half
      const outsideZ = Math.max(clearBack - worldZ, worldZ - clearFront)
      for (let indexX = 0; indexX < grid; indexX++) {
        const worldX = (indexX / segments) * size - half
        const outsideX = Math.abs(worldX) - clearX
        const ramp = Math.min(
          1,
          Math.max(0, Math.max(outsideX, outsideZ)) / blend,
        )
        const offset = indexZ * grid + indexX
        heights[offset] =
          (heights[offset] - base) * ramp * ramp * (3 - 2 * ramp)
      }
    }

    const position = geometry.getAttribute("position")
    const normal = geometry.getAttribute("normal")
    let lowest = Infinity
    let highest = -Infinity
    for (let indexZ = 0; indexZ < grid; indexZ++) {
      const back = Math.max(0, indexZ - 1)
      const front = Math.min(grid - 1, indexZ + 1)
      for (let indexX = 0; indexX < grid; indexX++) {
        const offset = indexZ * grid + indexX
        const height = heights[offset]
        position.setY(offset, height)
        const left = Math.max(0, indexX - 1)
        const right = Math.min(grid - 1, indexX + 1)
        const slopeX =
          (heights[indexZ * grid + left] - heights[indexZ * grid + right]) /
          ((right - left) * cellSize)
        const slopeZ =
          (heights[back * grid + indexX] - heights[front * grid + indexX]) /
          ((front - back) * cellSize)
        const length = Math.hypot(slopeX, 1, slopeZ)
        normal.setXYZ(offset, slopeX / length, 1 / length, slopeZ / length)
        if (height < lowest) lowest = height
        if (height > highest) highest = height
      }
    }
    position.needsUpdate = true
    normal.needsUpdate = true
    geometry.computeBoundingSphere()
    terrain.minY = lowest
    terrain.maxY = highest
    terrain.minHeight.value = lowest
    terrain.maxHeight.value = highest
  }

  // TODO: Validate
  /**
   * Make outdoor materials in the group ignore fog and emissive glow and light
   * them only by the sky and moon.
   *
   * TODO: Warning: This docstring was AI generated.
   */
  private dressOutdoors(group: THREE.Object3D) {
    group.traverse((object) => {
      const mesh = object as THREE.Mesh
      if (!mesh.isMesh) return
      const materials = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material]
      for (const material of materials) {
        if (this.dressed.has(material)) continue
        this.dressed.add(material)
        const lit = material as THREE.MeshStandardMaterial & { fog: boolean }
        lit.fog = false
        lit.emissive?.setHex(0x000000)
        lit.lightsNode = lights(this.outdoorLights)
      }
    })
  }

  // TODO: Validate
  dispose() {
    this.parkingLot.dispose()
    this.sidewalk.dispose()
    this.trees.dispose()
    this.forest.dispose()
    this.terrain.dispose()
    this.lamps.dispose()
  }
}
