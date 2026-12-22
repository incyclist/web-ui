import { describe, test, expect } from 'vitest'
import { RideLine } from './rideLine'

describe('RideLine', () => {
    test('interpolates by route distance', () => {
        const line = new RideLine(new Float32Array([0, 0, 0, 0, 2, 2, 0, 1, 4, 2, 2, 5]))
        expect(line.at(1)).toEqual({ x: 1, y: 0, z: 0.5 })
        expect(line.at(3)).toEqual({ x: 2, y: 1, z: 3 })
        expect(line.at(-5).x).toBe(0)
        expect(line.at(99).z).toBe(5)
        expect([line.from, line.to]).toEqual([0, 4])
    })
})
