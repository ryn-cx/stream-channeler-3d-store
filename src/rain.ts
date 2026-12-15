// TODO: Validate
import * as THREE from "three"
import {
  abs,
  float,
  hash,
  instanceIndex,
  max,
  mod,
  positionGeometry,
  select,
  texture,
  uniform,
  uv,
  vec3,
  vec4,
} from "three/tsl"
import {
  LineBasicNodeMaterial,
  MeshBasicNodeMaterial,
  type Node,
} from "three/webgpu"
import { createRippleTexture } from "./caseTexture"

const maximumDrops = 20000
// Each drop's ripple lives for about a tenth of its fall cycle, so 5,000
// splashing drops keep about 500 ripples on screen, the old ring buffer size.
const maximumSplashingDrops = 5000
const spawnHeight = 26
const streakLength = 0.7
const roofHeight = 3.3
const rippleSeconds = 1 / 2.6
// The cycle counter wraps at this many cycles so the hash seeds stay below
// 2^24, where floats stop holding whole numbers exactly.
const cyclesBeforeRepeat = 251

// TODO: Validate
/**
 * Rain streaks and splash ripples over the lot, animated entirely on the GPU.
 * Every drop falls from the spawn height to the ground or a roof, then waits
 * long enough for its ripple to fade before it starts again at a new random
 * spot. The CPU only advances one cycle counter each frame.
 *
 * TODO: Warning: This docstring was AI generated.
 */
export class Rain {
  readonly tvRoomRainRoof = new THREE.Box2(
    new THREE.Vector2(),
    new THREE.Vector2(),
  )
  private rain: THREE.LineSegments
  private splashes: THREE.Mesh
  private splashGeometry: THREE.InstancedBufferGeometry
  private rainSpeed = uniform(8)
  // How far a drop travels in one cycle: its fall plus enough extra distance
  // at the current speed for its ripple to fade before the drop restarts.
  private cycleDistance = uniform(spawnHeight + rippleSeconds * 8)
  private rainCycles = uniform(0)

  // TODO: Validate
  constructor(
    scene: THREE.Scene,
    rainSpanX: number,
    rainSpanZ: number,
    rainCenterZ: number,
    rainRoofX: number,
    rainRoofZ: number,
  ) {
    // The uniforms hold the box's own vectors, so setting the TV room roof
    // later moves the sheltered area without rebuilding the materials.
    const tvRoomMin = uniform(this.tvRoomRainRoof.min)
    const tvRoomMax = uniform(this.tvRoomRainRoof.max)
    // TODO: Validate
    /**
     * Return the nodes describing where a drop is in its current cycle: its
     * spot, the height it lands at, how far it has fallen, and how far it
     * falls before landing.
     *
     * TODO: Warning: This docstring was AI generated.
     */
    const dropState = (dropIndex: Node<"float">) => {
      const cyclePosition = this.rainCycles.add(hash(dropIndex.mul(7)))
      const cycleSeed = dropIndex
        .mul(2)
        .add(mod(cyclePosition.floor(), cyclesBeforeRepeat).mul(40009))
      const x = hash(cycleSeed).sub(0.5).mul(rainSpanX)
      const z = hash(cycleSeed.add(1)).sub(0.5).mul(rainSpanZ).add(rainCenterZ)
      const underStoreRoof = abs(x)
        .lessThan(rainRoofX)
        .and(z.lessThan(rainRoofZ))
      const underTvRoomRoof = x
        .greaterThan(tvRoomMin.x)
        .and(x.lessThan(tvRoomMax.x))
        .and(z.greaterThan(tvRoomMin.y))
        .and(z.lessThan(tvRoomMax.y))
      const landingHeight = select(
        underStoreRoof.or(underTvRoomRoof),
        float(roofHeight),
        float(0),
      )
      return {
        x,
        z,
        landingHeight,
        fallen: cyclePosition.fract().mul(this.cycleDistance),
        landingDistance: float(spawnHeight - streakLength).sub(landingHeight),
      }
    }

    // Each streak vertex stores its drop index in x and 0 for the top end or 1
    // for the bottom end in y. The shader computes the real position.
    const streakVertices = new Float32Array(maximumDrops * 6)
    for (let drop = 0; drop < maximumDrops; drop++) {
      streakVertices[drop * 6] = drop
      streakVertices[drop * 6 + 3] = drop
      streakVertices[drop * 6 + 4] = 1
    }
    const rainGeometry = new THREE.BufferGeometry()
    rainGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(streakVertices, 3),
    )
    rainGeometry.setDrawRange(0, 0)
    const streak = dropState(positionGeometry.x)
    const streakY = float(spawnHeight)
      .sub(streak.fallen)
      .sub(positionGeometry.y.mul(streakLength))
    const rainMaterial = new LineBasicNodeMaterial({
      color: 0xc4dcff,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      fog: false,
    })
    // A landed drop is moved below the ground until its next cycle starts.
    rainMaterial.positionNode = vec3(
      streak.x,
      select(streak.fallen.greaterThan(streak.landingDistance), -100, streakY),
      streak.z,
    )
    this.rain = new THREE.LineSegments(rainGeometry, rainMaterial)
    this.rain.frustumCulled = false
    scene.add(this.rain)

    const splashPlane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
    this.splashGeometry = new THREE.InstancedBufferGeometry()
    this.splashGeometry.setIndex(splashPlane.getIndex())
    this.splashGeometry.setAttribute(
      "position",
      splashPlane.getAttribute("position"),
    )
    this.splashGeometry.setAttribute("uv", splashPlane.getAttribute("uv"))
    this.splashGeometry.instanceCount = 0
    const splash = dropState(float(instanceIndex))
    const splashRippleAge = splash.fallen
      .sub(splash.landingDistance)
      .div(max(this.rainSpeed, 0.001))
      .div(rippleSeconds)
    const rippling = splashRippleAge
      .greaterThanEqual(0)
      .and(splashRippleAge.lessThan(1))
    const spread = select(rippling, splashRippleAge.mul(0.75).add(0.12), 0)
    const splashMaterial = new MeshBasicNodeMaterial({
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
    splashMaterial.positionNode = positionGeometry
      .mul(vec3(spread, 1, spread))
      .add(vec3(splash.x, splash.landingHeight.add(0.02), splash.z))
    const ripple = texture(createRippleTexture(), uv())
    splashMaterial.colorNode = vec4(
      ripple.rgb.mul(float(1).sub(splashRippleAge).mul(0.7)),
      ripple.a,
    )
    this.splashes = new THREE.Mesh(this.splashGeometry, splashMaterial)
    this.splashes.frustumCulled = false
    scene.add(this.splashes)
  }

  // TODO: Validate
  /**
   * Set how many rain streaks fall and how fast.
   *
   * TODO: Warning: This docstring was AI generated.
   */
  setRain(drops: number, speed: number) {
    const shownDrops = Math.min(Math.round(drops), maximumDrops)
    this.rainSpeed.value = speed
    this.cycleDistance.value = spawnHeight + rippleSeconds * speed
    this.rain.geometry.setDrawRange(0, shownDrops * 2)
    this.splashGeometry.instanceCount = Math.min(
      shownDrops,
      maximumSplashingDrops,
    )
  }

  // TODO: Validate
  /**
   * Advance every drop by the distance the rain falls in this frame.
   *
   * TODO: Warning: This docstring was AI generated.
   */
  fallRain(delta: number) {
    const raining = this.rain.geometry.drawRange.count > 0
    this.rain.visible = raining
    this.splashes.visible = raining
    if (!raining) return
    this.rainCycles.value =
      (this.rainCycles.value +
        (delta * this.rainSpeed.value) / this.cycleDistance.value) %
      cyclesBeforeRepeat
  }
}
