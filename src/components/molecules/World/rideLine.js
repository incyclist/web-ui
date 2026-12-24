/** world frame (x east, y north, z up) to glTF/three frame (y up) */
export const toGl = (x, y, z) => [x, z, -y]

/**
 * End of the loaded content as seen from s. In a circuit it lies at most one lap ahead: a limit that was sent before the
 * view crossed the join still counts from the old lap.
 *
 * @param {number|undefined} limit undefined: nothing is missing
 * @param {number} s
 * @param {number|undefined} lap length of the lap, undefined: no circuit
 */
export const limitFrom = (limit, s, lap) => {
    if (limit === undefined)
        return Infinity
    return lap && limit - s > lap ? limit - lap : limit
}

/** The ride line: x,y,z (world frame, z up) of the road under the rider by route distance. Records are [s,x,y,z]. */
export class RideLine {
    /**
     * @param {Float32Array} data
     * @param {boolean} [loop] a circuit: the end runs into the start
     */
    constructor(data, loop = false) {
        this.data = data
        this.count = data.length / 4
        this.from = data[0]
        this.to = data[(this.count - 1) * 4]
        /** length of the lap, undefined if it is no circuit */
        this.lap = loop ? this.to - this.from : undefined
    }

    /** the position on the line: beyond an end it goes on at the other one in a circuit, and stays at the end otherwise */
    position(s) {
        if (this.lap)
            return this.from + (((s - this.from) % this.lap) + this.lap) % this.lap
        return Math.min(Math.max(s, this.from), this.to)
    }

    /** @returns {{x:number,y:number,z:number}} */
    at(s, out = { x: 0, y: 0, z: 0 }) {
        const d = this.data
        const n = this.count
        if (s <= this.from) { out.x = d[1]; out.y = d[2]; out.z = d[3]; return out }
        if (s >= this.to) { const o = (n - 1) * 4; out.x = d[o + 1]; out.y = d[o + 2]; out.z = d[o + 3]; return out }

        let lo = 0, hi = n - 1
        while (hi - lo > 1) {
            const mid = (lo + hi) >> 1
            if (d[mid * 4] <= s) lo = mid; else hi = mid
        }
        const a = lo * 4, b = hi * 4
        const span = d[b] - d[a]
        const t = span > 0 ? (s - d[a]) / span : 0
        out.x = d[a + 1] + (d[b + 1] - d[a + 1]) * t
        out.y = d[a + 2] + (d[b + 2] - d[a + 2]) * t
        out.z = d[a + 3] + (d[b + 3] - d[a + 3]) * t
        return out
    }
}
