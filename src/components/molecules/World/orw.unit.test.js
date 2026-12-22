import { describe, test, expect } from 'vitest'
import { readIndex, RideLine, pickTier, WorldError } from './orw'

const enc = (o) => new TextEncoder().encode(JSON.stringify(o)).buffer

describe('orw', () => {
    const base = { format: 'orw', formatVersion: '0.1', path: { url: 'path.bin', step: 2, count: 3 }, tiers: { mid: { chunks: [] }, low: { chunks: [] } } }

    test('reads a valid index', () => {
        expect(readIndex(enc(base)).formatVersion).toBe('0.1')
    })

    test('refuses an unknown 0.x version', () => {
        expect(() => readIndex(enc({ ...base, formatVersion: '0.2' }))).toThrow(WorldError)
    })

    test('picks the tier asked for, else the closest lower one, else a higher one', () => {
        expect(pickTier(base, 'mid')).toBe('mid')
        expect(pickTier(base, 'high')).toBe('mid')
        expect(pickTier({ tiers: { high: {} } }, 'low')).toBe('high')
    })

    test('ride line interpolates by route distance', () => {
        const f = new Float32Array([0, 0, 0, 0, 2, 2, 0, 1, 4, 2, 2, 5])
        const line = new RideLine(f.buffer, { count: 3 })
        expect(line.at(1)).toEqual({ x: 1, y: 0, z: 0.5 })
        expect(line.at(3)).toEqual({ x: 2, y: 1, z: 3 })
        expect(line.at(-5).x).toBe(0)
        expect(line.at(99).z).toBe(5)
    })

    test('refuses a ride line of the wrong size', () => {
        expect(() => new RideLine(new ArrayBuffer(10), { count: 3 })).toThrow(WorldError)
    })
})
