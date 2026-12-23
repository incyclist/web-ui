import { describe, expect, test } from 'vitest'
import { MIN_RATIO, nextPixelRatio, SHADOW_MAX_FRAMES, SHADOW_STEP, shadowDue } from './framePacing'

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
