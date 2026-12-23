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
 * @param {{ ratio: number, maxRatio: number, fps: number, slowSeconds?: number, quickSeconds?: number }} p
 *   current and largest pixel ratio, frame rate of the last second, seconds slow / quick so far
 * @returns {{ ratio: number, slowSeconds: number, quickSeconds: number }} the pixel ratio to use and the new counters
 */
export const nextPixelRatio = ({ ratio, maxRatio, fps, slowSeconds = 0, quickSeconds = 0 }) => {
    const slow = fps < SLOW_FPS ? slowSeconds + 1 : 0
    const quick = fps >= QUICK_FPS ? quickSeconds + 1 : 0
    const minRatio = Math.min(MIN_RATIO, maxRatio)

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
