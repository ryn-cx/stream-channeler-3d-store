// TODO: Validate
import * as THREE from "three"
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { WoodNodeMaterial } from "three/addons/materials/WoodNodeMaterial.js"
import { lights } from "three/tsl"
import type { WebGPURenderer } from "three/webgpu"
import tvRoomFurnitureUrl from "./assets/video-store-furniture.glb?url"
import { createCarpetTexture, createLabelTexture } from "./caseTexture"
import {
  buildRunOrder,
  type DoorLeaf,
  type ShelfRun,
  type Slot,
} from "./storeLayout"
import type { TvTrailerPlayer } from "./tvTrailerPlayer"

// TODO: Validate
/**
 * The store state the TV room adds itself to: the scene, the shared lists of
 * clickable meshes, shelves, colliders, and door leaves, and the couch
 * positions the player movement reads.
 *
 * TODO: Warning: This docstring was AI generated.
 */
export type TvRoomStore = {
  scene: THREE.Scene
  renderer: WebGPURenderer
  camera: THREE.PerspectiveCamera
  indoorLight: THREE.AmbientLight
  tvTrailerPlayer: TvTrailerPlayer
  roomMaterials: THREE.MeshStandardMaterial[]
  doorLeaves: DoorLeaf[]
  swatches: THREE.Mesh[]
  shelves: THREE.InstancedMesh[]
  colliders: THREE.Box3[]
  couchSeatedPosition: THREE.Vector3
  couchStandingPosition: THREE.Vector3
  couchLookTarget: THREE.Vector3
  rainRoof: THREE.Box2 | undefined
  buildInstanced: (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    placements: THREE.Matrix4[],
  ) => THREE.InstancedMesh
  isDisposed: () => boolean
}

// TODO: Validate
/**
 * The TV room off the side of the store: its walls, door, two bookcases that
 * become shelf runs, the TV with its trailer controls, and the couch,
 * tables, and lamps loaded from a model file.
 *
 * TODO: Warning: This docstring was AI generated.
 */
export class TvRoom {
  readonly couchCaseSlot: Slot
  readonly tvTitleSign: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  private store: TvRoomStore
  private tvRoomLamps: THREE.PointLight[] = []
  private tvRoomCarpetRepeat = new THREE.Vector2()
  private tvRoomFloorMaterial: THREE.MeshStandardMaterial
  private tvRoomWoodMaterial: WoodNodeMaterial
  private tvRoomWoodFallback: THREE.MeshStandardMaterial | null = null

  // TODO: Validate
  /**
   * Build the TV room beside a store of the given size and add its bookcases
   * to the runs.
   *
   * TODO: Warning: This docstring was AI generated.
   */
  constructor(
    store: TvRoomStore,
    {
      width,
      depth,
      tvRoomCenterZ,
      tvRoomDoorZ,
      tvRoomDepth,
      levels,
      doorFrameMaterial,
      runs,
      slotWidth,
      bay,
    }: {
      width: number
      depth: number
      tvRoomCenterZ: number
      tvRoomDoorZ: number
      tvRoomDepth: number
      levels: number[]
      doorFrameMaterial: THREE.Material
      runs: ShelfRun[]
      slotWidth: number
      bay: number
    },
  ) {
    this.store = store
    const doorWallX = -width / 2
    const farWallX = doorWallX - tvRoomDepth
    const tvRoomMaxZ = depth / 2
    const tvRoomMinZ = 2 * tvRoomCenterZ - tvRoomMaxZ
    const tvRoomWidth = tvRoomMaxZ - tvRoomMinZ
    const bookcaseLength = slotWidth * bay
    const bookcaseGap = (tvRoomWidth - 2 * bookcaseLength - 2.6) / 4
    const couchCenterX = farWallX + 3.24

    for (const side of [-1, 1]) {
      const tvRoomLamp = new THREE.PointLight(0xffd9a0, 2.5, 7, 2)
      tvRoomLamp.position.set(couchCenterX, 0.83, tvRoomCenterZ + side * 1.465)
      tvRoomLamp.updateMatrixWorld()
      this.tvRoomLamps.push(tvRoomLamp)
    }
    const tvRoomLights = lights([this.store.indoorLight, ...this.tvRoomLamps])

    const tvRoomWallMaterial = new THREE.MeshStandardMaterial({
      color: 0xd8b13a,
      roughness: 0.9,
      side: THREE.DoubleSide,
    })
    this.store.roomMaterials.push(tvRoomWallMaterial)
    const tvRoomCeilingMaterial = new THREE.MeshStandardMaterial({
      color: 0x8f8f8f,
      roughness: 1,
    })
    this.tvRoomCarpetRepeat.set(tvRoomDepth / 1.5, tvRoomWidth / 1.5)
    const tvRoomFloorMaterial = new THREE.MeshStandardMaterial({
      map: createCarpetTexture(),
      color: 0xbababa,
      roughness: 1,
      metalness: 0,
    })
    tvRoomFloorMaterial.map?.repeat.copy(this.tvRoomCarpetRepeat)
    this.tvRoomFloorMaterial = tvRoomFloorMaterial
    const tvRoomWoodMaterial = WoodNodeMaterial.fromPreset("maple", "matte")
    tvRoomWoodMaterial.transformationMatrix.makeScale(4, 4, 4)
    this.tvRoomWoodMaterial = tvRoomWoodMaterial
    const tvBodyMaterial = new THREE.MeshStandardMaterial({
      color: 0x13a08f,
      roughness: 0.45,
    })
    const tvTrimMaterial = new THREE.MeshStandardMaterial({
      color: 0x0c7a6c,
      roughness: 0.5,
    })
    const tvBezelMaterial = new THREE.MeshStandardMaterial({
      color: 0x9fb3a6,
      roughness: 0.6,
    })
    for (const material of [
      tvRoomWallMaterial,
      tvRoomCeilingMaterial,
      tvRoomFloorMaterial,
      tvRoomWoodMaterial,
      tvBodyMaterial,
      tvTrimMaterial,
      tvBezelMaterial,
    ]) {
      material.lightsNode = tvRoomLights
    }

    const tvRoomFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(tvRoomDepth, tvRoomWidth),
      tvRoomFloorMaterial,
    )
    tvRoomFloor.rotation.x = -Math.PI / 2
    tvRoomFloor.position.set(farWallX + tvRoomDepth / 2, 0, tvRoomCenterZ)
    const tvRoomCeiling = new THREE.Mesh(
      new THREE.PlaneGeometry(tvRoomDepth, tvRoomWidth),
      tvRoomCeilingMaterial,
    )
    tvRoomCeiling.rotation.x = Math.PI / 2
    tvRoomCeiling.position.set(farWallX + tvRoomDepth / 2, 3.2, tvRoomCenterZ)
    this.store.scene.add(tvRoomFloor, tvRoomCeiling)

    for (const [centerX, centerZ, length, turn, bottom] of [
      [farWallX, tvRoomCenterZ, tvRoomWidth, Math.PI / 2, 0],
      [farWallX + tvRoomDepth / 2, tvRoomMinZ, tvRoomDepth, 0, 0],
      [
        doorWallX - 0.005,
        (tvRoomMinZ + tvRoomDoorZ - 0.5) / 2,
        tvRoomDoorZ - 0.5 - tvRoomMinZ,
        -Math.PI / 2,
        0,
      ],
      [
        doorWallX - 0.005,
        (tvRoomDoorZ + 0.5 + tvRoomMaxZ) / 2,
        tvRoomMaxZ - tvRoomDoorZ - 0.5,
        -Math.PI / 2,
        0,
      ],
      [doorWallX - 0.005, tvRoomDoorZ, 1, -Math.PI / 2, 2.1],
    ]) {
      const tvRoomWall = new THREE.Mesh(
        new THREE.PlaneGeometry(length, 3.2 - bottom),
        tvRoomWallMaterial,
      )
      tvRoomWall.position.set(centerX, (3.2 + bottom) / 2, centerZ)
      tvRoomWall.rotation.y = turn
      this.store.scene.add(tvRoomWall)
    }

    for (const side of [-1, 1]) {
      const doorJamb = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 2.1, 0.06),
        doorFrameMaterial,
      )
      doorJamb.position.set(doorWallX, 1.05, tvRoomDoorZ + side * 0.53)
      this.store.scene.add(doorJamb)
    }
    const doorHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.06, 1.12),
      doorFrameMaterial,
    )
    doorHead.position.set(doorWallX, 2.13, tvRoomDoorZ)
    this.store.scene.add(doorHead)

    const doorLeafIndex = this.store.doorLeaves.length
    const doorLeaf = new THREE.Group()
    doorLeaf.position.set(doorWallX, 0, tvRoomDoorZ - 0.5)
    this.store.scene.add(doorLeaf)
    this.store.doorLeaves.push({
      group: doorLeaf,
      swing: -Math.PI / 2,
      open: false,
      collider: new THREE.Box3(
        new THREE.Vector3(doorWallX - 0.05, 0, tvRoomDoorZ - 0.5),
        new THREE.Vector3(doorWallX + 0.05, 3.2, tvRoomDoorZ + 0.5),
      ),
    })
    const doorSlab = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 2.1, 0.98),
      tvRoomWoodMaterial,
    )
    doorSlab.position.set(0, 1.05, 0.5)
    const doorParts: THREE.Mesh[] = [doorSlab]
    for (const side of [-1, 1]) {
      const doorKnob = new THREE.Mesh(
        new THREE.SphereGeometry(0.035, 12, 8),
        doorFrameMaterial,
      )
      doorKnob.position.set(side * 0.05, 1, 0.88)
      doorParts.push(doorKnob)
    }
    for (const doorPart of doorParts) {
      doorPart.userData = { toggle: "door", leaf: doorLeafIndex }
      doorLeaf.add(doorPart)
      this.store.swatches.push(doorPart)
    }

    const bookcaseX = farWallX + 0.3
    const bookcaseSpinePlacements: THREE.Matrix4[] = []
    const bookcaseBasePlacements: THREE.Matrix4[] = []
    const bookcaseBoardPlacements: THREE.Matrix4[] = []
    const bookcaseEndPanelPlacements: THREE.Matrix4[] = []
    for (const [bookcaseStartZ, endcap] of [
      [tvRoomMinZ + bookcaseGap, "front"],
      [tvRoomMaxZ - bookcaseGap - bookcaseLength, "back"],
    ] as const) {
      const bookcaseCenterZ = bookcaseStartZ + bookcaseLength / 2
      bookcaseSpinePlacements.push(
        new THREE.Matrix4().makeTranslation(bookcaseX, 1.025, bookcaseCenterZ),
      )
      bookcaseBasePlacements.push(
        new THREE.Matrix4().makeTranslation(bookcaseX, 0.11, bookcaseCenterZ),
      )
      for (const end of [-1, 1]) {
        bookcaseEndPanelPlacements.push(
          new THREE.Matrix4().makeTranslation(
            bookcaseX,
            1.025,
            bookcaseCenterZ + end * (bookcaseLength / 2 + 0.04),
          ),
        )
      }
      const rows: Slot[][] = []
      for (const level of levels) {
        bookcaseBoardPlacements.push(
          new THREE.Matrix4().makeTranslation(
            bookcaseX + 0.2325,
            level - 0.015,
            bookcaseCenterZ,
          ),
        )
        const row: Slot[] = []
        for (let index = 0; index < bay; index++) {
          row.push({
            position: new THREE.Vector3(
              bookcaseX + 0.2446,
              level + 0.092,
              bookcaseStartZ + slotWidth * (index + 0.5),
            ),
            facing: new THREE.Vector3(1, 0, 0),
          })
        }
        rows.push(row)
      }
      runs.push({
        levels: rows,
        order: buildRunOrder(rows),
        fill: buildRunOrder(rows),
        readsAlongFill: true,
        aisle: null,
        side: "left",
        unit: null,
        endcap,
      })
    }
    this.store.shelves.push(
      this.store.buildInstanced(
        new THREE.BoxGeometry(0.33, 2.05, bookcaseLength),
        tvRoomWoodMaterial,
        bookcaseSpinePlacements,
      ),
      this.store.buildInstanced(
        new THREE.BoxGeometry(0.6, 0.22, bookcaseLength),
        tvRoomWoodMaterial,
        bookcaseBasePlacements,
      ),
      this.store.buildInstanced(
        new THREE.BoxGeometry(0.135, 0.03, bookcaseLength),
        tvRoomWoodMaterial,
        bookcaseBoardPlacements,
      ),
      this.store.buildInstanced(
        new THREE.BoxGeometry(0.6, 2.05, 0.08),
        tvRoomWoodMaterial,
        bookcaseEndPanelPlacements,
      ),
    )

    const tv = new THREE.Group()
    const tvBody = new THREE.Mesh(
      new RoundedBoxGeometry(2.4, 1.6, 0.9, 4, 0.15),
      tvBodyMaterial,
    )
    tvBody.position.y = 1.1
    tvBody.userData = { toggle: "tv" }
    tv.add(tvBody)
    const tvBezel = new THREE.Mesh(
      new THREE.PlaneGeometry(2.04, 1.29),
      tvBezelMaterial,
    )
    tvBezel.position.set(0, 1.1, 0.451)
    tv.add(tvBezel)
    const tvScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 1.15),
      this.store.tvTrailerPlayer.tvBlackScreenMaterial,
    )
    tvScreen.position.set(0, 1.1, 0.452)
    tvScreen.userData = { toggle: "tv" }
    tv.add(tvScreen)
    this.store.tvTrailerPlayer.tvScreen = tvScreen
    for (const side of [-1, 1]) {
      const tvLeg = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.34, 0.18),
        tvTrimMaterial,
      )
      tvLeg.position.set(side * 0.8, 0.15, 0)
      tvLeg.rotation.z = side * 0.35
      tv.add(tvLeg)
      const antennaLean = side * 0.6
      const antennaRod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.85).translate(0, 0.425, 0),
        tvTrimMaterial,
      )
      antennaRod.position.set(0, 1.9, 0)
      antennaRod.rotation.z = antennaLean
      tv.add(antennaRod)
      const antennaTip = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 12, 8),
        tvTrimMaterial,
      )
      antennaTip.position.set(
        -Math.sin(antennaLean) * 0.85,
        1.9 + Math.cos(antennaLean) * 0.85,
        0,
      )
      tv.add(antennaTip)
    }
    const antennaBase = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      tvTrimMaterial,
    )
    antennaBase.position.set(0, 1.9, 0)
    tv.add(antennaBase)
    tv.position.set(farWallX + 0.55, 0, tvRoomCenterZ)
    tv.rotation.y = Math.PI / 2
    this.store.scene.add(tv)
    this.store.swatches.push(tvBody, tvScreen)
    this.couchCaseSlot = {
      position: new THREE.Vector3(farWallX + 3.12, 0.46, tvRoomCenterZ - 0.45),
      facing: new THREE.Vector3(0, 1, 0),
    }
    const tvTitleSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, 0.45),
      new THREE.MeshBasicMaterial({ toneMapped: false }),
    )
    tvTitleSign.position.set(farWallX + 0.7, 2.155, tvRoomCenterZ)
    tvTitleSign.rotation.y = Math.PI / 2
    tvTitleSign.visible = false
    tvTitleSign.layers.disableAll()
    tvTitleSign.userData = { toggle: "tv-title" }
    this.store.swatches.push(tvTitleSign)
    this.store.scene.add(tvTitleSign)
    this.tvTitleSign = tvTitleSign

    for (const [toggle, label, controlZ] of [
      ["tv-back", "<< 10s", 0.45],
      ["tv-pause", "Pause", 0],
      ["tv-forward", "10s >>", -0.45],
    ] as const) {
      const tvVideoControl = new THREE.Mesh(
        new THREE.PlaneGeometry(0.4, 0.125),
        new THREE.MeshBasicMaterial({ map: createLabelTexture(label) }),
      )
      tvVideoControl.position.set(
        farWallX + 1.02,
        0.38,
        tvRoomCenterZ + controlZ,
      )
      tvVideoControl.rotation.y = Math.PI / 2
      tvVideoControl.userData = { toggle }
      tvVideoControl.visible = false
      tvVideoControl.layers.disableAll()
      this.store.scene.add(tvVideoControl)
      this.store.swatches.push(tvVideoControl)
      this.store.tvTrailerPlayer.tvVideoControls.push(tvVideoControl)
      if (toggle === "tv-pause") {
        this.store.tvTrailerPlayer.tvPauseButton = tvVideoControl
      }
    }

    for (const [toggle, label, buttonX, buttonZ, buttonWidth] of [
      ["trailer-counter", "Take it to the Counter", 2.045, 0.22, 0.62],
      ["tv-stop", "Stop", 2.045, -0.33, 0.36],
      ["trailer-previous", "Previous", 1.805, 0.3, 0.5],
      ["trailer-next", "Next", 1.805, -0.3, 0.5],
    ] as const) {
      const tvTrailerButton = new THREE.Mesh(
        new THREE.PlaneGeometry(buttonWidth, buttonWidth * 0.3125),
        new THREE.MeshBasicMaterial({ map: createLabelTexture(label) }),
      )
      tvTrailerButton.position.set(
        farWallX + buttonX,
        0.395,
        tvRoomCenterZ + buttonZ,
      )
      tvTrailerButton.rotation.set(-Math.PI / 2, 0, Math.PI / 2)
      tvTrailerButton.userData = { toggle }
      this.store.scene.add(tvTrailerButton)
      this.store.swatches.push(tvTrailerButton)
      if (toggle === "tv-stop") continue
      tvTrailerButton.visible = false
      tvTrailerButton.layers.disableAll()
      this.store.tvTrailerPlayer.tvTrailerButtons.push(tvTrailerButton)
    }

    for (const [minX, minZ, maxX, maxZ] of [
      [farWallX - 0.2, tvRoomMinZ - 0.2, farWallX, tvRoomMaxZ + 0.2],
      [farWallX - 0.2, tvRoomMinZ - 0.2, doorWallX, tvRoomMinZ],
      [farWallX - 0.2, tvRoomMaxZ, doorWallX, tvRoomMaxZ + 0.2],
      [
        farWallX,
        tvRoomMinZ + bookcaseGap - 0.08,
        farWallX + 0.6,
        tvRoomMinZ + bookcaseGap + bookcaseLength + 0.08,
      ],
      [
        farWallX,
        tvRoomMaxZ - bookcaseGap - bookcaseLength - 0.08,
        farWallX + 0.6,
        tvRoomMaxZ - bookcaseGap + 0.08,
      ],
      [farWallX + 0.1, tvRoomCenterZ - 1.2, farWallX + 1, tvRoomCenterZ + 1.2],
      [
        farWallX + 1.66,
        tvRoomCenterZ - 0.6,
        farWallX + 2.19,
        tvRoomCenterZ + 0.6,
      ],
      [
        farWallX + 2.85,
        tvRoomCenterZ - 1.1,
        farWallX + 3.63,
        tvRoomCenterZ + 1.1,
      ],
      [
        couchCenterX - 0.265,
        tvRoomCenterZ - 1.73,
        couchCenterX + 0.265,
        tvRoomCenterZ - 1.2,
      ],
      [
        couchCenterX - 0.265,
        tvRoomCenterZ + 1.2,
        couchCenterX + 0.265,
        tvRoomCenterZ + 1.73,
      ],
    ]) {
      this.store.colliders.push(
        new THREE.Box3(
          new THREE.Vector3(minX, 0, minZ),
          new THREE.Vector3(maxX, 3.2, maxZ),
        ),
      )
    }

    this.store.rainRoof?.set(
      new THREE.Vector2(farWallX, tvRoomMinZ),
      new THREE.Vector2(doorWallX, tvRoomMaxZ),
    )
    void this.loadTvRoomFurniture(farWallX, tvRoomCenterZ, tvRoomLights)
  }

  // TODO: Validate
  /**
   * Load the couch, coffee table, side tables, and table lamps into the TV
   * room, lit only by the TV room lights with the lamp shades glowing.
   *
   * TODO: Warning: This docstring was AI generated.
   */
  private async loadTvRoomFurniture(
    farWallX: number,
    tvRoomCenterZ: number,
    tvRoomLights: ReturnType<typeof lights>,
  ) {
    const furniture = await new GLTFLoader().loadAsync(tvRoomFurnitureUrl)
    if (this.store.isDisposed()) return
    furniture.scene.traverse((object) => {
      const mesh = object as THREE.Mesh
      if (!mesh.isMesh) return
      const material = mesh.material as THREE.MeshStandardMaterial
      material.lightsNode = tvRoomLights
      if (material.name === "lamp_shade") {
        material.emissive.set(0xffd9a0)
        material.emissiveMap = material.map
        material.emissiveIntensity = 0.8
      }
    })
    furniture.scene.traverse((object) => {
      object.frustumCulled = false
    })
    await this.store.renderer.compileAsync(
      furniture.scene,
      this.store.camera,
      this.store.scene,
    )
    if (this.store.isDisposed()) return
    furniture.scene.traverse((object) => {
      object.frustumCulled = true
    })
    const couch = furniture.scene.getObjectByName("couch")
    const coffeeTable = furniture.scene.getObjectByName("coffee_table")
    const sideTable = furniture.scene.getObjectByName("side_table")
    const lamp = furniture.scene.getObjectByName("lamp")
    if (!couch || !coffeeTable || !sideTable || !lamp) return
    couch.position.set(farWallX + 3.17, 0, tvRoomCenterZ)
    couch.rotation.y = -Math.PI / 2
    couch.traverse((object) => {
      const mesh = object as THREE.Mesh
      if (!mesh.isMesh) return
      mesh.userData = { toggle: "couch" }
      this.store.swatches.push(mesh)
    })
    this.store.couchSeatedPosition.set(farWallX + 3.1, 1.15, tvRoomCenterZ)
    this.store.couchStandingPosition.set(farWallX + 2.52, 1.65, tvRoomCenterZ)
    this.store.couchLookTarget.set(farWallX + 1, 1.1, tvRoomCenterZ)
    coffeeTable.position.set(farWallX + 1.925, 0, tvRoomCenterZ)
    coffeeTable.rotation.y = Math.PI / 2
    this.store.scene.add(couch, coffeeTable)
    for (const side of [-1, 1]) {
      const sideTableCopy = sideTable.clone()
      sideTableCopy.position.set(
        farWallX + 3.24,
        0,
        tvRoomCenterZ + side * 1.465,
      )
      const lampCopy = lamp.clone()
      lampCopy.position.set(farWallX + 3.24, 0.39, tvRoomCenterZ + side * 1.465)
      this.store.scene.add(sideTableCopy, lampCopy)
    }
  }

  // TODO: Validate
  /**
   * Swap the TV room's grain shader wood for a plain wood material, for the
   * WebGL backend.
   *
   * TODO: Warning: This docstring was AI generated.
   */
  switchToWebglWoodFallback() {
    const tvRoomWood = this.tvRoomWoodMaterial
    const tvRoomWoodFallback = new THREE.MeshStandardMaterial({
      color: tvRoomWood.lightGrainColor.clone(),
      roughness: 0.8,
      metalness: 0,
    })
    tvRoomWoodFallback.lightsNode = tvRoomWood.lightsNode
    this.tvRoomWoodFallback = tvRoomWoodFallback
    this.store.scene.traverse((object) => {
      const mesh = object as THREE.Mesh
      if (mesh.material === tvRoomWood) mesh.material = tvRoomWoodFallback
    })
  }

  // TODO: Validate
  setCarpetHue(hue: number) {
    this.tvRoomFloorMaterial.map?.dispose()
    this.tvRoomFloorMaterial.map = createCarpetTexture(hue)
    this.tvRoomFloorMaterial.map.repeat.copy(this.tvRoomCarpetRepeat)
    this.tvRoomFloorMaterial.needsUpdate = true
  }

  // TODO: Validate
  setWoodColor(color: number) {
    this.tvRoomWoodMaterial.lightGrainColor.set(color)
    this.tvRoomWoodMaterial.darkGrainColor.set(color).multiplyScalar(0.85)
    this.tvRoomWoodFallback?.color.set(color)
  }

  // TODO: Validate
  dispose() {
    for (const tvRoomLamp of this.tvRoomLamps) tvRoomLamp.dispose()
  }
}
