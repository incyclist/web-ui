import { describe, expect, test } from 'vitest'
import { fpsLimit, frameDue, MIN_RATIO, nextPixelRatio, refreshRate, SHADOW_MAX_FRAMES, SHADOW_STEP, shadowDue } from './framePacing'

describe('shadowDue', () => {
    test('no shadow map yet: due', () => {
        expect(shadowDue({ s: 0, shadedAt: undefined, framesSince: 0 })).toBe(true)
    })
    test('rider moved less than the step: not due', () => {
        expect(shadowDue({ s: 100 + SHADOW_STEP, shadedAt: 100, framesSince: 1 })).toBe(false)
    })
    test('rider moved more than the step, in either direction: due', () => {
        expect(shadowDue({ s: 100.1 + SHADOW_STEP, shadedAt: 100, framesSince: 1 })).toBe(true)
        expect(shadowDue({ s: 99.9 - SHADOW_STEP, shadedAt: 100, framesSince: 1 })).toBe(true)
    })
    test('rider stands still: due again after the frame limit (new scenery)', () => {
        expect(shadowDue({ s: 100, shadedAt: 100, framesSince: SHADOW_MAX_FRAMES - 1 })).toBe(false)
        expect(shadowDue({ s: 100, shadedAt: 100, framesSince: SHADOW_MAX_FRAMES })).toBe(true)
    })
})

describe('nextPixelRatio', () => {
    test('one slow second: no change yet, counted', () => {
        expect(nextPixelRatio({ ratio: 1.5, maxRatio: 1.5, fps: 10 })).toEqual({ ratio: 1.5, slowSeconds: 1, quickSeconds: 0 })
    })
    test('second slow second: one step down, counters reset', () => {
        expect(nextPixelRatio({ ratio: 1.5, maxRatio: 1.5, fps: 10, slowSeconds: 1 })).toEqual({ ratio: 1.4, slowSeconds: 0, quickSeconds: 0 })
    })
    test('never below the minimum', () => {
        expect(nextPixelRatio({ ratio: MIN_RATIO, maxRatio: 1.5, fps: 5, slowSeconds: 5 }).ratio).toBe(MIN_RATIO)
        expect(nextPixelRatio({ ratio: 0.65, maxRatio: 1.5, fps: 5, slowSeconds: 5 }).ratio).toBe(MIN_RATIO)
    })
    test('a largest ratio below the minimum is kept', () => {
        expect(nextPixelRatio({ ratio: 0.5, maxRatio: 0.5, fps: 5, slowSeconds: 5 }).ratio).toBe(0.5)
    })
    test('a tier can go below the default minimum, down to its own floor', () => {
        expect(nextPixelRatio({ ratio: MIN_RATIO, maxRatio: 0.8, floor: 0.5, fps: 5, slowSeconds: 5 }).ratio).toBe(0.5)
        expect(nextPixelRatio({ ratio: 0.5, maxRatio: 0.8, floor: 0.5, fps: 5, slowSeconds: 5 }).ratio).toBe(0.5)
    })
    test('a frame rate in between resets both counters', () => {
        expect(nextPixelRatio({ ratio: 1, maxRatio: 1.5, fps: 30, slowSeconds: 1, quickSeconds: 4 })).toEqual({ ratio: 1, slowSeconds: 0, quickSeconds: 0 })
    })
    test('five quick seconds: one step up', () => {
        expect(nextPixelRatio({ ratio: 1, maxRatio: 1.5, fps: 60, quickSeconds: 4 })).toEqual({ ratio: 1.1, slowSeconds: 0, quickSeconds: 0 })
    })
    test('never above the largest ratio', () => {
        expect(nextPixelRatio({ ratio: 1.5, maxRatio: 1.5, fps: 60, quickSeconds: 10 }).ratio).toBe(1.5)
        expect(nextPixelRatio({ ratio: 1.45, maxRatio: 1.5, fps: 60, quickSeconds: 10 }).ratio).toBe(1.5)
    })
    test('a largest ratio that is not on one decimal stays the limit', () => {
        expect(nextPixelRatio({ ratio: 1.2, maxRatio: 1.25, fps: 60, quickSeconds: 4 }).ratio).toBe(1.25)
        expect(nextPixelRatio({ ratio: 1.25, maxRatio: 1.25, fps: 10, slowSeconds: 1 }).ratio).toBeLessThan(1.25)
    })
    test('steps stay on one decimal (no floating point drift)', () => {
        let state = { ratio: 1.5, slowSeconds: 0, quickSeconds: 0 }
        for (let i = 0; i < 20; i++)
            state = nextPixelRatio({ ...state, maxRatio: 1.5, fps: 10 })
        expect(state.ratio).toBe(MIN_RATIO)
    })
})

describe('nextPixelRatio with a frame rate limit', () => {
    test('running at the limit counts as quick', () => {
        expect(nextPixelRatio({ ratio: 1, maxRatio: 1.5, fps: 29.8, limit: 30, quickSeconds: 4 }).ratio).toBe(1.1)
    })
    test('running below the limit does not', () => {
        expect(nextPixelRatio({ ratio: 1, maxRatio: 1.5, fps: 27, limit: 30, quickSeconds: 4 }).ratio).toBe(1)
    })
})

describe('fpsLimit', () => {
    const limit = (kmh, refresh, current) => Math.round(fpsLimit({ speed: kmh / 3.6, refresh, current }))

    test.each([
        [0, 60, 30], [30, 60, 30], [35, 60, 60], [80, 60, 60],
        [0, 120, 30], [30, 120, 30], [35, 120, 40], [45, 120, 60], [80, 120, 60],
        [30, 90, 30], [40, 90, 45], [80, 90, 45],
        [20, 59.94, 30], [80, 119.88, 60], [30, 24, 24]
    ])('%i km/h on a %f Hz screen: %i fps', (kmh, refresh, expected) => {
        expect(limit(kmh, refresh)).toBe(expected)
    })
    test('goes up at once, but down only with a margin', () => {
        expect(limit(31, 60, 30)).toBe(60)
        expect(limit(29, 60, 60)).toBe(60)
        expect(limit(26, 60, 60)).toBe(30)
    })
})

describe('frameDue', () => {
    test('30 fps on a 120 Hz screen: every fourth refresh', () => {
        expect(frameDue({ elapsed: 25, limit: 30, refresh: 120 })).toBe(false)
        expect(frameDue({ elapsed: 33.2, limit: 30, refresh: 120 })).toBe(true)
    })
    test('a late frame is drawn at once', () => {
        expect(frameDue({ elapsed: 50, limit: 30, refresh: 60 })).toBe(true)
    })
})

describe('refreshRate', () => {
    test('late refreshes are ignored', () => {
        expect(Math.round(refreshRate([16.7, 16.6, 33.3, 16.7, 50]))).toBe(60)
    })
    test('nothing measured yet: 60', () => {
        expect(refreshRate([])).toBe(60)
    })
})
