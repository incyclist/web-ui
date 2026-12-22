// Reader for Open Ride World (ORW) packages: index (world.json) and ride line (path.bin).
// No dependency on the rest of web-ui, no dependency on three.

export const SUPPORTED_VERSIONS = ['0.1']
export const TIERS = ['high', 'mid', 'low']

export const readIndex = (buffer) => {
    const index = JSON.parse(new TextDecoder().decode(buffer))
    if (index?.format !== 'orw')
        throw new WorldError('format', 'not an ORW package')
    if (!SUPPORTED_VERSIONS.includes(index.formatVersion))
        throw new WorldError('format-version', `unsupported ORW version ${index.formatVersion}`)
    if (!index.path?.url || !index.tiers)
        throw new WorldError('format', 'index is incomplete')
    return index
}

export class WorldError extends Error {
    constructor(code, message) {
        super(message)
        this.code = code
    }
}

/** the tier asked for, or the next lower one the package has (then the next higher) */
export const pickTier = (index, wanted) => {
    const have = TIERS.filter(t => index.tiers[t])
    if (!have.length)
        throw new WorldError('format', 'package has no tier')
    const i = Math.max(TIERS.indexOf(wanted), 0)
    const order = [...TIERS.slice(i), ...TIERS.slice(0, i).reverse()]
    return order.find(t => have.includes(t))
}

/** The ride line: x,y,z (world frame, z up) of the road under the rider by route distance */
export class RideLine {
    constructor(buffer, spec) {
        if (buffer.byteLength !== spec.count * 16)
            throw new WorldError('format', `path.bin has ${buffer.byteLength} bytes, expected ${spec.count * 16}`)
        this.data = new Float32Array(buffer)
        this.count = spec.count
        this.from = this.data[0]
        this.to = this.data[(this.count - 1) * 4]
    }

    /** @returns {{x:number,y:number,z:number}} */
    at(s, out = { x: 0, y: 0, z: 0 }) {
        const d = this.data
        const n = this.count
        if (s <= this.from) { out.x = d[1]; out.y = d[2]; out.z = d[3]; return out }
        if (s >= this.to) { const o = (n - 1) * 4; out.x = d[o + 1]; out.y = d[o + 2]; out.z = d[o + 3]; return out }

        // binary search for the segment (the step is constant in practice, but do not rely on it)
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

/** chunks of a tier of one kind, sorted by start */
export const chunksOf = (index, tier, kind) =>
    (index.tiers[tier].chunks ?? []).filter(c => c.kind === kind).sort((a, b) => a.from - b.from)

export const overlaps = (chunk, from, to) => chunk.to >= from && chunk.from <= to

/** world frame (x east, y north, z up) to glTF/three frame (y up) */
export const toGl = (x, y, z) => [x, z, -y]
