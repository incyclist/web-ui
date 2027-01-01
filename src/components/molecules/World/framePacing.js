/**
 * Frame pacing of the world renderer: decides when the shadow map is drawn again and how the pixel ratio follows the
 * frame rate. Pure functions, so that the rules can be tested without WebGL.
 */

/** the shadow map is drawn again once the rider has moved this far (m) */
export const SHADOW_STEP = 5
/** ... or after this many frames, so that newly shown scenery gets its shadows */
export const SHADOW_MAX_FRAMES = 60

/** below this frame rate the picture gets coarser */
export const SLOW_FPS = 24
/** at this frame rate or more the picture gets finer again */
export const QUICK_FPS = 40
/** seconds below SLOW_FPS before the pixel ratio goes down */
export const SLOW_SECONDS = 2
/** seconds at QUICK_FPS or more before the pixel ratio goes up */
export const QUICK_SECONDS = 5
/** step of the pixel ratio */
export const RATIO_STEP = 0.1
/** the pixel ratio never goes below this */
export const MIN_RATIO = 0.6

/** frame rate limit up to 30 km/h ... */
export const MIN_FPS_LIMIT = 30
/** ... and the highest one, whatever the speed */
export const MAX_FPS_LIMIT = 60
/** the limit goes down only once the speed is this much (km/h) below the point where it went up */
export const LIMIT_MARGIN = 3

/** the lowest frame rate of at least `wanted` that the screen shows with even spacing (at most MAX_FPS_LIMIT) */
const evenRate = (wanted, refresh) => {
    let n = Math.max(1, Math.floor(refresh / wanted + 0.05))
    while (refresh / n > MAX_FPS_LIMIT * 1.05)
        n++
    return refresh / n
}

/**
 * Frame rate limit that follows the speed: as many frames per second as km/h (30 to 60), so that the way travelled
 * per frame stays about the same. It is always a whole fraction of the refresh rate: anything else judders.
 *
 * @param {{ speed: number, refresh: number, current?: number }} p speed (m/s), refresh rate of the screen (Hz) and the
 *   limit used so far
 * @returns {number} frames per second
 */
export const fpsLimit = ({ speed, refresh, current }) => {
    const at = (kmh) => evenRate(Math.min(Math.max(kmh, MIN_FPS_LIMIT), MAX_FPS_LIMIT), refresh)
    const limit = at(speed * 3.6)
    return current > limit ? Math.min(current, at(speed * 3.6 + LIMIT_MARGIN)) : limit
}

/**
 * Checks if this refresh of the screen has to draw a frame.
 *
 * @param {{ elapsed: number, limit: number, refresh: number }} p time since the last frame drawn (ms), frame rate limit
 *   and refresh rate of the screen
 * @returns {boolean}
 */
export const frameDue = ({ elapsed, limit, refresh }) => elapsed >= 1000 / limit - 500 / refresh

/**
 * Refresh rate of the screen, from the latest times between two refreshes. Late ones are ignored.
 *
 * @param {number[]} intervals (ms)
 * @returns {number} Hz
 */
export const refreshRate = (intervals) => {
    const sorted = intervals.filter(ms => ms > 2).sort((a, b) => a - b)
    return sorted.length ? 1000 / sorted[Math.floor(sorted.length * 0.25)] : 60
}

/**
 * Checks if the shadow map has to be drawn again in this frame.
 *
 * @param {{ s: number, shadedAt?: number, framesSince: number }} p rider position (m), position of the last
 *   shadow map (undefined: none yet) and frames drawn since
 * @returns {boolean}
 */
export const shadowDue = ({ s, shadedAt, framesSince }) =>
    shadedAt === undefined || Math.abs(s - shadedAt) > SHADOW_STEP || framesSince >= SHADOW_MAX_FRAMES

/**
 * Adapts the pixel ratio to the frame rate of the last second: a device that cannot keep up gets a coarser picture
 * instead of a jerky one.
 *
 * @param {{ ratio: number, maxRatio: number, floor?: number, fps: number, limit?: number, slowSeconds?: number, quickSeconds?: number }} p
 *   current and largest pixel ratio, lowest pixel ratio (default MIN_RATIO), frame rate of the last second, frame rate
 *   limit (undefined: none), seconds slow / quick so far
 * @returns {{ ratio: number, slowSeconds: number, quickSeconds: number }} the pixel ratio to use and the new counters
 */
export const nextPixelRatio = ({ ratio, maxRatio, floor = MIN_RATIO, fps, limit = Infinity, slowSeconds = 0, quickSeconds = 0 }) => {
    const slow = fps < SLOW_FPS ? slowSeconds + 1 : 0
    const quick = fps >= Math.min(QUICK_FPS, limit * 0.95) ? quickSeconds + 1 : 0
    const minRatio = Math.min(floor, maxRatio)

    // rounded before the limits are applied: a largest ratio such as 1.25 (device pixel ratio) stays the limit
    const round = (v) => Math.round(v * 10) / 10
    let want = ratio
    if (slow >= SLOW_SECONDS && ratio > minRatio)
        want = Math.max(minRatio, round(ratio - RATIO_STEP))
    else if (quick >= QUICK_SECONDS && ratio < maxRatio)
        want = Math.min(maxRatio, round(ratio + RATIO_STEP))

    if (want === ratio)
        return { ratio, slowSeconds: slow, quickSeconds: quick }
    return { ratio: want, slowSeconds: 0, quickSeconds: 0 }
}
