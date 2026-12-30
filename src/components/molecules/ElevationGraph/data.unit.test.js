import { describe, test, expect } from 'vitest'
import { ElevationGraphData } from './data'

// height of the y-axis above the lowest point, without the space reserved below it
const span = (props, elevations) => {
    const data = new ElevationGraphData(props)
    data.height = 100
    data.get = () => elevations.map((y, x) => ({ x, y }))
    const [, yDomain] = data.getDisplayMaxValues(false)
    return yDomain[1] - Math.min(...elevations)
}

describe('ElevationGraphData - height span', () => {

    test('stays as before without a minimum ratio', () => {
        expect(span({ range: 2000 }, [100, 101])).toBe(10)
    })

    test('keeps a flat section flat with a minimum ratio', () => {
        expect(span({ range: 500, minSpanRatio: 0.05 }, [100, 101])).toBe(25)
    })

    test('grows with a steep section', () => {
        expect(span({ range: 500, minSpanRatio: 0.05 }, [100, 160])).toBe(60)
    })

    test('converts the minimum into the display unit', () => {
        expect(span({ range: 1000, minSpanRatio: 0.05, yScale: { value: 3 } }, [100, 101])).toBe(150)
    })
})
