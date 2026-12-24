import { describe, test, expect } from 'vitest'
import { limitFrom, RideLine } from './rideLine'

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

describe('circuit', () => {
    const data = new Float32Array([0, 0, 0, 5, 566, 100, 0, 7, 1132, 0, 0, 5])

    test.each([[8, 8], [1131, 1131], [1132, 0], [1139, 7], [-1, 1131]])('position %d is %d on the line', (s, expected) => {
        expect(new RideLine(data, true).position(s)).toBe(expected)
    })
    test('no circuit: the position stays at the ends', () => {
        const line = new RideLine(data)
        expect([line.position(1139), line.position(-1), line.lap]).toEqual([1132, 0, undefined])
    })
    test('end and start are the same place', () => {
        const line = new RideLine(data, true)
        expect(line.at(1131.999).x).toBeCloseTo(line.at(line.position(1132)).x, 2)
    })
    test('limit: at most one lap ahead; none if nothing is missing', () => {
        expect(limitFrom(1620, 1125, 1132)).toBe(1620)       // beyond the join
        expect(limitFrom(1620, 2, 1132)).toBe(488)           // the view crossed the join meanwhile
        expect(limitFrom(1000, 20, undefined)).toBe(1000)
        expect(limitFrom(undefined, 20, 1132)).toBe(Infinity)
    })
})
