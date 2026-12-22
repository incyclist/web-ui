import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { chunksOf, overlaps, toGl } from './orw'

const PKG = 'orw://pkg/'
const CONCURRENCY = 3
const RETRIES = 3

const AHEAD = { high: 1500, mid: 1000, low: 700 }
const BEHIND = 300
const FAR_BEHIND = 2000
const FAR_AHEAD = 6000

/**
 * Loads and frees the chunks of one tier around the rider.
 * `load(path)` returns the bytes of a package file by its path relative to the package root.
 */
export class ChunkManager {
    constructor({ load, index, tier, group, onChunk, onFailed }) {
        this.load = load
        this.index = index
        this.tier = tier
        this.group = group
        this.onChunk = onChunk
        this.onFailed = onFailed

        this.near = chunksOf(index, tier, 'near')
        this.far = chunksOf(index, tier, 'far')
        this.loaded = new Map()      // id -> { chunk, object }
        this.pending = new Map()     // id -> true while loading
        this.failures = new Map()    // id -> count
        this.textures = new Map()    // path -> Promise<blobUrl>
        this.blobUrls = []
        this.disposed = false
    }

    /** what has to be there for the playhead at s (near and far) */
    wanted(s) {
        const ahead = AHEAD[this.tier] ?? AHEAD.high
        const near = this.near.filter(c => overlaps(c, s - BEHIND, s + ahead))
        const far = this.far.filter(c => overlaps(c, s - FAR_BEHIND, s + FAR_AHEAD))
        return [...near, ...far]
    }

    /** true when the near chunk(s) covering s (the rider's immediate surroundings) are loaded */
    isReadyAt(s) {
        const here = this.near.filter(c => overlaps(c, s - 5, s + 25))
        return here.length > 0 ? here.every(c => this.loaded.has(c.id)) : true
    }

    /** true when everything needed to start (-100 … +1000 and the first far tile) is loaded */
    isStartReady(s) {
        const need = [
            ...this.near.filter(c => overlaps(c, s - 100, s + 1000)),
            ...this.far.filter(c => overlaps(c, s, s)).slice(0, 1)
        ]
        return need.every(c => this.loaded.has(c.id))
    }

    progress(s) {
        const need = [
            ...this.near.filter(c => overlaps(c, s - 100, s + 1000)),
            ...this.far.filter(c => overlaps(c, s, s)).slice(0, 1)
        ]
        return { loaded: need.filter(c => this.loaded.has(c.id)).length, total: need.length }
    }

    update(s) {
        if (this.disposed)
            return

        const wanted = this.wanted(s)
        const wantedIds = new Set(wanted.map(c => c.id))

        // free chunks that are far outside of the window
        for (const [id, entry] of this.loaded) {
            if (wantedIds.has(id))
                continue
            const c = entry.chunk
            const margin = c.kind === 'near' ? BEHIND * 2 : FAR_BEHIND
            if (c.to < s - margin || c.from > s + (AHEAD[this.tier] ?? 1500) * 2 + (c.kind === 'far' ? FAR_AHEAD : 0))
                this.free(id)
        }

        // nearest first
        const todo = wanted
            .filter(c => !this.loaded.has(c.id) && !this.pending.has(c.id) && (this.failures.get(c.id) ?? 0) < RETRIES)
            .sort((a, b) => Math.abs((a.from + a.to) / 2 - s) - Math.abs((b.from + b.to) / 2 - s))

        for (const c of todo) {
            if (this.pending.size >= CONCURRENCY)
                break
            this.fetchChunk(c)
        }
    }

    async fetchChunk(chunk) {
        this.pending.set(chunk.id, true)
        const t0 = performance.now()
        try {
            const buffer = await this.load(chunk.url)
            if (this.disposed)
                return
            const gltf = await this.parse(buffer, chunk)
            if (this.disposed) {
                this.disposeObject(gltf.scene)
                return
            }
            const object = gltf.scene
            const [x, y, z] = toGl(...chunk.offset)
            object.position.set(x, y, z)
            object.traverse(o => {
                if (o.isMesh) {
                    o.castShadow = chunk.kind === 'near'
                    o.receiveShadow = true
                }
            })
            this.group.add(object)
            this.loaded.set(chunk.id, { chunk, object })
            this.onChunk?.({ path: chunk.url, bytes: buffer.byteLength, ms: Math.round(performance.now() - t0) })
        }
        catch (err) {
            const n = (this.failures.get(chunk.id) ?? 0) + 1
            this.failures.set(chunk.id, n)
            if (n >= RETRIES)
                this.onFailed?.(chunk, err)
            else
                setTimeout(() => this.pending.delete(chunk.id), 500 * n)   // retry with a back-off
            if (n < RETRIES)
                return
        }
        this.pending.delete(chunk.id)
    }

    async parse(buffer, chunk) {
        const dir = chunk.url.substring(0, chunk.url.lastIndexOf('/') + 1)
        const base = PKG + dir

        // textures are referenced relative to the chunk. Read them through `load` first, then let three
        // resolve the references to blob URLs synchronously.
        const paths = glbImageUris(buffer).map(uri => normalize(dir + uri))
        await Promise.all(paths.map(p => this.ensureTexture(p)))

        const manager = new THREE.LoadingManager()
        manager.setURLModifier((url) => url.startsWith(PKG) ? (this.textures.get(normalize(url.substring(PKG.length)))?.url ?? url) : url)
        const loader = new GLTFLoader(manager)
        loader.setMeshoptDecoder(MeshoptDecoder)
        return new Promise((resolve, reject) => loader.parse(buffer, base, resolve, reject))
    }

    /** shared textures are fetched once */
    ensureTexture(path) {
        let entry = this.textures.get(path)
        if (!entry) {
            entry = {}
            this.textures.set(path, entry)
            entry.promise = this.load(path).then(buf => {
                entry.url = URL.createObjectURL(new Blob([buf], { type: mimeOf(path) }))
                this.blobUrls.push(entry.url)
            }).catch(err => {
                this.textures.delete(path)   // retried with the next chunk that needs it
                throw err
            })
        }
        return entry.promise
    }

    free(id) {
        const entry = this.loaded.get(id)
        if (!entry)
            return
        this.group.remove(entry.object)
        this.disposeObject(entry.object)
        this.loaded.delete(id)
    }

    disposeObject(object) {
        object.traverse(o => {
            if (o.geometry)
                o.geometry.dispose()
            const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
            mats.forEach(m => m.dispose())   // textures are kept in the shared cache and freed with the manager
        })
    }

    dispose() {
        this.disposed = true
        for (const id of [...this.loaded.keys()])
            this.free(id)
        this.blobUrls.forEach(u => URL.revokeObjectURL(u))
        this.blobUrls = []
        this.textures.clear()
    }
}

/** the relative image URIs referenced by a GLB (external files only) */
const glbImageUris = (buffer) => {
    const view = new DataView(buffer)
    const jsonLength = view.getUint32(12, true)
    const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLength)))
    return (json.images ?? []).map(i => i.uri).filter(u => u && !u.startsWith('data:'))
}

/** resolves './' and '../' segments */
export const normalize = (path) => {
    const out = []
    for (const part of path.split('/')) {
        if (part === '..') out.pop()
        else if (part !== '.' && part !== '') out.push(part)
    }
    return out.join('/')
}

const mimeOf = (path) => path.endsWith('.png') ? 'image/png' : path.endsWith('.ktx2') ? 'image/ktx2' : 'image/jpeg'
