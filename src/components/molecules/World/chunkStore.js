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
    constructor({ load, group, onLoaded, onFailed, onFreed, onFetched, anisotropy = 1 }) {
        this.onFetched = onFetched
        this.anisotropy = anisotropy
        this.load = load
        this.group = group
        this.onLoaded = onLoaded
        this.onFailed = onFailed
        this.onFreed = onFreed

        this.chunks = new Map()      // id -> { chunk, object, textures: string[] }
        this.pending = new Set()
        this.textures = new Map()    // path -> { promise, url, refs }
        this.disposed = false
        this.queue = Promise.resolve()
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
            const tRead = performance.now()
            paths = glbImageUris(buffer).map(uri => normalize(dirOf(cmd.url) + uri))
            paths.forEach(p => this.retain(p))
            // the files of the chunk (the textures are shared and fetched once)
            await Promise.all(paths.map(p => this.textures.get(p).file))
            const tTextures = performance.now()
            const fetchedBytes = buffer.byteLength + this.newTextureBytes(paths)
            this.onFetched?.({ id: cmd.id, bytes: fetchedBytes })

            // decoding and building run on the main thread: one chunk at a time, so that the frames in between are not starved
            const gltf = await this.enqueue(() => (this.disposed || !this.pending.has(cmd.id)) ? null : this.parse(buffer, cmd.url))
            const tParsed = performance.now()

            // freed (or disposed) while it was loading
            if (!gltf || this.disposed || !this.pending.has(cmd.id)) {
                if (gltf)
                    this.disposeObject(gltf.scene)
                this.release(paths)
                return
            }
            const object = gltf.scene
            this.applyLook(object)
            const [x, y, z] = toGl(...cmd.offset)
            object.position.set(x, y, z)
            object.traverse(o => {
                if (o.isMesh) {
                    // terrain, road and water receive shadows but do not cast them (as in the reference viewer)
                    const cls = o.userData?.gltfExtensions?.ORW_feature?.class ?? o.parent?.userData?.gltfExtensions?.ORW_feature?.class
                    o.castShadow = cmd.kind === 'near' && cls !== 'terrain' && cls !== 'road' && cls !== 'water' && !o.material?.transparent
                    o.receiveShadow = true
                }
            })
            this.group.add(object)
            this.chunks.set(cmd.id, { object, paths, ranges: cmd.ranges })
            if (cmd.ranges)
                object.visible = false   // shown by showAt()
            this.pending.delete(cmd.id)
            this.onLoaded?.({
                id: cmd.id, bytes: fetchedBytes, ms: Math.round(tParsed - t0),
                readMs: Math.round(tRead - t0), textureMs: Math.round(tTextures - tRead), parseMs: Math.round(tParsed - tTextures)
            })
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

    /** runs jobs one after the other */
    enqueue(job) {
        const run = this.queue.then(job)
        this.queue = run.catch(() => {})
        return run
    }

    async parse(buffer, url) {
        // textures are referenced relative to the chunk; their files are already here (see add), so three can
        // resolve the references to blob URLs synchronously.

        const dir = dirOf(url)
        const manager = new THREE.LoadingManager()
        manager.setURLModifier((u) => u.startsWith(PKG) ? (this.textures.get(normalize(u.substring(PKG.length)))?.url ?? u) : u)
        const loader = new GLTFLoader(manager)
        loader.setMeshoptDecoder(MeshoptDecoder)

        // All chunks name the same texture files, but GLTFLoader makes a new texture (and GPU upload) per chunk.
        // Textures are shared by file: one per file, disposed with the last chunk that uses it.
        loader.register((parser) => ({
            name: 'orw-shared-textures',
            loadTexture: (i) => {
                const source = parser.json.textures?.[i]?.source
                const uri = parser.json.images?.[source]?.uri
                if (!uri || uri.startsWith('data:'))
                    return null
                const entry = this.textures.get(normalize(dir + uri))
                if (!entry)
                    return null
                const path = normalize(dir + uri)
                entry.texture = entry.texture ?? parser.loadTextureImage(i, source, parser.textureLoader).then(t => {
                    t.anisotropy = this.anisotropy    // glTF cannot express it; without it roads and walls blur a few metres ahead
                    t.userData.orwPath = path
                    return t
                })
                return entry.texture
            }
        }))
        const gltf = await new Promise((resolve, reject) => loader.parse(buffer, PKG + dir, resolve, reject))
        return gltf
    }

    /** shared textures are fetched once and reference counted: they go away with the last chunk using them */
    retain(path) {
        let entry = this.textures.get(path)
        if (!entry) {
            entry = { refs: 0, bytes: 0 }
            this.textures.set(path, entry)
            entry.file = this.load(path).then(buf => {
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
            if (--entry.refs <= 0)
                this.dropTexture(p, entry)
        }
    }

    dropTexture(path, entry) {
        this.textures.delete(path)
        entry.texture?.then(t => t.dispose(), () => {})
        if (entry.url)
            URL.revokeObjectURL(entry.url)
    }

    /** chunks with load ranges are shown only while the playhead is inside one of them */
    showAt(s) {
        for (const { object, ranges } of this.chunks.values()) {
            if (ranges)
                object.visible = ranges.some(([a, b]) => s >= a && s < b)
        }
    }

    /** bytes of texture files that were fetched for this chunk: a file shared with an earlier chunk is counted once */
    newTextureBytes(paths) {
        return paths.reduce((sum, p) => {
            const e = this.textures.get(p)
            if (!e || e.counted)
                return sum
            e.counted = true
            return sum + e.bytes
        }, 0)
    }

    /** the look settings that glTF cannot express: leaves, cut-outs, ground markings */
    applyLook(object) {
        const feature = (o) => o.userData?.gltfExtensions?.ORW_feature
        object.traverse(o => {
            if (!o.isMesh)
                return
            const translucency = feature(o)?.translucency ?? feature(o.parent ?? o)?.translucency
            const mats = Array.isArray(o.material) ? o.material : [o.material]
            o.material = Array.isArray(o.material) ? mats.map(m => this.lookOf(m, translucency)) : this.lookOf(mats[0], translucency)

            // cracks, manholes: lie just above the road, drawn after the opaque surfaces, no shadow
            if (mats.some(m => m?.map?.userData?.orwPath?.includes('wear'))) {
                o.castShadow = false
                o.renderOrder = 1
            }
        })
    }

    lookOf(m, translucency) {
        if (m.alphaTest > 0)
            m.alphaToCoverage = true
        return translucency === undefined ? m : leafy(m, translucency)
    }

    /** geometry and materials; the textures are shared and go with the last chunk that uses them (release) */
    disposeObject(object) {
        object.traverse(o => {
            o.geometry?.dispose()
            const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
            mats.forEach(m => m.dispose())
        })
    }

    dispose() {
        this.disposed = true
        this.pending.clear()
        for (const id of [...this.chunks.keys()])
            this.free(id)
        for (const [p, e] of [...this.textures])
            this.dropTexture(p, e)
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

/**
 * Leaves (nodes with ORW_feature.translucency): partial coverage instead of a hard cut, cards seen on edge fade out,
 * normals are not flipped on back faces, light shines through.
 * The replacements depend on the text of the three.js shader chunks; `swap` warns when one does not match any more.
 */
const swap = (name, chunk, from, to) => {
    if (!chunk.includes(from))
        console.warn(`world: shader chunk ${name} changed, leaf look is not applied`)
    return chunk.replace(from, to)
}

const leafy = (material, t) => {
    const m = material.clone()
    m.onBeforeCompile = (sh) => {
        sh.fragmentShader = sh.fragmentShader
            .replace('#include <normal_fragment_begin>',
                swap('normal_fragment_begin', THREE.ShaderChunk.normal_fragment_begin, 'gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
            .replace('#include <map_fragment>',
                swap('map_fragment', THREE.ShaderChunk.map_fragment, 'texture2D( map, vMapUv )', 'texture2D( map, vMapUv, -0.8 )'))
            .replace('#include <alphatest_fragment>', `
                vec3 cardN = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
                diffuseColor.a = smoothstep(0.12, 0.8, diffuseColor.a) * smoothstep(0.04, 0.24, abs(dot(cardN, normalize(vViewPosition))));
                if (diffuseColor.a < 0.1) discard;`)
            .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
                reflectedLight.directSpecular *= 0.15;
                reflectedLight.indirectDiffuse += diffuseColor.rgb * ${(0.8 * t).toFixed(3)};`)
    }
    m.customProgramCacheKey = () => 'leafy' + t
    return m
}
