// TODO: Validate
import Stats from "three/addons/libs/stats.module.js"

// TODO: Validate
/**
 * The debug panel on the right edge of the store: frames per second, draw
 * calls, and the distance to whatever is under the crosshair. It is hidden
 * until the FPS setting turns it on.
 *
 * TODO: Warning: This docstring was AI generated.
 */
export class StatsOverlay {
  private stats = new Stats()
  private drawCallPanel = new Stats.Panel("CALLS", "#ff8", "#221")
  private statsPanel = document.createElement("div")
  private distancePanel = document.createElement("div")
  private drawCallsShownAt = 0
  private drawCallPeak = 0

  // TODO: Validate
  constructor(container: HTMLElement) {
    this.statsPanel.style.cssText =
      "position:absolute;right:0;top:50%;transform:translateY(-50%);display:none;gap:2px;opacity:0.9;z-index:10"
    this.stats.dom.style.cssText = "cursor:pointer"
    this.distancePanel.style.cssText =
      "min-width:80px;height:48px;padding:0 8px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;white-space:nowrap;background:#022;color:#0ff;font:bold 12px Helvetica,Arial,sans-serif"
    this.statsPanel.append(
      this.distancePanel,
      this.drawCallPanel.dom,
      this.stats.dom,
    )
    container.appendChild(this.statsPanel)
  }

  // TODO: Validate
  /**
   * Count a frame for the frames per second panel.
   *
   * TODO: Warning: This docstring was AI generated.
   */
  countFrame() {
    this.stats.update()
  }

  // TODO: Validate
  /**
   * Show the draw call count and, while the panel is visible, the pointed
   * distance, at most every 500 milliseconds. The distance is only read when
   * it will be shown, since reading it casts a ray.
   *
   * TODO: Warning: This docstring was AI generated.
   */
  showFrameDetails(
    drawCalls: number,
    readPointedDistance: () => string | null,
  ) {
    const now = performance.now()
    if (now - this.drawCallsShownAt <= 500) return
    this.drawCallsShownAt = now
    this.drawCallPeak = Math.max(this.drawCallPeak, drawCalls)
    this.drawCallPanel.update(drawCalls, Math.max(this.drawCallPeak * 1.2, 1))
    if (this.statsPanel.style.display !== "none") {
      this.distancePanel.textContent = readPointedDistance() ?? "– m"
    }
  }

  // TODO: Validate
  setVisible(visible: boolean) {
    this.statsPanel.style.display = visible ? "flex" : "none"
  }

  // TODO: Validate
  dispose() {
    this.statsPanel.remove()
  }
}
