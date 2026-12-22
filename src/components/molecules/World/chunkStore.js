import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { toGl } from './rideLine'

const PKG = 'orw://pkg/'

/**
 * Executes the load/free commands of the world: fetches a chunk, parses it, adds it to the scene and releases
 * everything (geometry, materials, textures) again on free. It does not decide what to load: that is services' job.
 *
 * `load(path)` returns the bytes of a package file by its path relative to the package root.
 */
export class ChunkStore {
    constructor({ load, group, onLoaded, onFailed, onFreed }) {
        this.load = load
        this.group = group
        this.onLoaded = onLoaded
        this.onFailed = onFailed
        this.onFreed = onFreed

        this.chunks = new Map()      // id -> { chunk, object, textures: string[] }
        this.pending = new Set()
        this.textures = new Map()    // path -> { promise, url, refs }
        this.disposed = false
    }

    get size() { return this.chunks.size }

    has(id) { return this.chunks.has(id) }

    async add(cmd) {
        if (this.disposed || this.chunks.has(cmd.id) || this.pending.has(cmd.id))
            return
        this.pending.add(cmd.id)
        const t0 = performance.now()
        let paths = []
        try {
            const buffer = await this.load(cmd.url)
            paths = glbImageUris(buffer).map(uri => normalize(dirOf(cmd.url) + uri))
            paths.forEach(p => this.retain(p))
            const gltf = await this.parse(buffer, cmd.url, paths)

            // freed (or disposed) while it was loading
            if (this.disposed || !this.pending.has(cmd.id)) {
                this.disposeObject(gltf.scene)
                this.release(paths)
                return
            }
            const object = gltf.scene
            const [x, y, z] = toGl(...cmd.offset)
            object.position.set(x, y, z)
            object.traverse(o => {
                if (o.isMesh) {
                    o.castShadow = cmd.kind === 'near'
                    o.receiveShadow = true
                }
            })
            this.group.add(object)
            this.chunks.set(cmd.id, { object, paths })
            this.pending.delete(cmd.id)
            this.onLoaded?.({ id: cmd.id, bytes: buffer.byteLength + this.textureBytes(paths), ms: Math.round(performance.now() - t0) })
        }
        catch (err) {
            this.release(paths)
            this.pending.delete(cmd.id)
            if (!this.disposed)
                this.onFailed?.({ id: cmd.id, error: err?.message ?? String(err) })
        }
    }

    free(id) {
        if (this.pending.delete(id) && !this.chunks.has(id)) {
            // still loading: dropped when it arrives
            this.onFreed?.({ id })
            return
        }
        const entry = this.chunks.get(id)
        if (!entry)
            return
        this.group.remove(entry.object)
        this.disposeObject(entry.object)
        this.release(entry.paths)
        this.chunks.delete(id)
        this.onFreed?.({ id })
    }

    async parse(buffer, url, paths) {
        // textures are referenced relative to the chunk. Read them through `load` first, then let three
        // resolve the references to blob URLs synchronously.
        await Promise.all(paths.map(p => this.textures.get(p).promise))

        const manager = new THREE.LoadingManager()
        manager.setURLModifier((u) => u.startsWith(PKG) ? (this.textures.get(normalize(u.substring(PKG.length)))?.url ?? u) : u)
        const loader = new GLTFLoader(manager)
        loader.setMeshoptDecoder(MeshoptDecoder)
        return new Promise((resolve, reject) => loader.parse(buffer, PKG + dirOf(url), resolve, reject))
    }

    /** shared textures are fetched once and reference counted: the blob URL goes away with the last chunk using it */
    retain(path) {
        let entry = this.textures.get(path)
        if (!entry) {
            entry = { refs: 0, bytes: 0 }
            this.textures.set(path, entry)
            entry.promise = this.load(path).then(buf => {
                entry.bytes = buf.byteLength
                entry.url = URL.createObjectURL(new Blob([buf], { type: mimeOf(path) }))
            }).catch(err => {
                if (this.textures.get(path) === entry)
                    this.textures.delete(path)   // retried with the next chunk that needs it
                throw err
            })
        }
        entry.refs++
    }

    release(paths) {
        for (const p of paths) {
            const entry = this.textures.get(p)
            if (!entry)
                continue
            if (--entry.refs <= 0) {
                if (entry.url)
                    URL.revokeObjectURL(entry.url)
                this.textures.delete(p)
            }
        }
    }

    textureBytes(paths) {
        return paths.reduce((sum, p) => sum + (this.textures.get(p)?.bytes ?? 0), 0)
    }

    /** geometry, materials AND the textures of the materials (they are created per chunk by the loader) */
    disposeObject(object) {
        object.traverse(o => {
            o.geometry?.dispose()
            const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
            mats.forEach(m => {
                Object.values(m).forEach(v => { if (v?.isTexture) v.dispose() })
                m.dispose()
            })
        })
    }

    dispose() {
        this.disposed = true
        this.pending.clear()
        for (const id of [...this.chunks.keys()])
            this.free(id)
        for (const e of this.textures.values())
            if (e.url) URL.revokeObjectURL(e.url)
        this.textures.clear()
    }
}

const dirOf = (url) => url.substring(0, url.lastIndexOf('/') + 1)

/** the relative image URIs referenced by a GLB (external files only) */
export const glbImageUris = (buffer) => {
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
