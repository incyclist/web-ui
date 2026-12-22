import * as THREE from 'three'
import { readIndex, RideLine, pickTier, WorldError, toGl } from './orw'
import { ChunkManager } from './chunks'

const EYE_HEIGHT = 1.4
const FOV = 55
const LOOK_AHEAD = 8
const SPEED_RAMP = 0.5          // s
const PLAYBACK_INTERVAL = 250   // ms
const STATS_INTERVAL = 10000    // ms
const WAIT_MARGIN = 15          // m: the playhead stops this far before missing content

// haze as in the ORW spec: 1 - exp(-d / distance), not three's squared default
let fogPatched = false
const patchFog = () => {
    if (fogPatched)
        return
    fogPatched = true
    THREE.ShaderChunk.fog_fragment = THREE.ShaderChunk.fog_fragment.replace(
        'float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );',
        'float fogFactor = 1.0 - exp( - fogDensity * vFogDepth );')
}

const TIER_SETTINGS = {
    high: { shadowMap: 2048, shadowRange: 180, pixelRatio: Infinity, shadows: true },
    mid: { shadowMap: 1024, shadowRange: 90, pixelRatio: 1.5, shadows: true },
    low: { shadowMap: 0, shadowRange: 0, pixelRatio: 1.0, shadows: false }
}

const colour = (rgb) => new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2], THREE.LinearSRGBColorSpace)

/**
 * Creates the 3D view of an ORW world on a canvas.
 * @param {HTMLCanvasElement} canvas
 * @param {{ load: (path:string)=>Promise<ArrayBuffer>, tier?: 'high'|'mid'|'low', eyeHeight?: number, fov?: number }} opts
 */
export const createWorldRenderer = (canvas, opts) => {
    const handlers = {}
    const emit = (name, payload) => (handlers[name] ?? []).forEach(cb => { try { cb(payload) } catch (e) { console.error(e) } })
    const on = (name, cb) => { (handlers[name] = handlers[name] ?? []).push(cb) }

    const state = {
        tier: opts.tier ?? 'high',
        eye: opts.eyeHeight ?? EYE_HEIGHT,
        s: 0,                 // playhead (route distance)
        targetSpeed: 0,
        speed: 0,
        paused: false,
        waiting: false,
        waitingSince: 0,
        ready: false,
        disposed: false,
        index: undefined,
        line: undefined,
        chunks: undefined,
        lastTs: 0,
        lastPlayback: 0,
        lastStats: 0,
        frames: [],
        pitch: 0
    }

    patchFog()
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    if (!renderer.capabilities.isWebGL2) {
        // WebGLRenderer in three >= 163 is always WebGL2; kept for readability
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.0

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(opts.fov ?? FOV, 16 / 9, 0.3, 20000)
    const root = new THREE.Group()
    scene.add(root)

    const hemi = new THREE.HemisphereLight(0xffffff, 0x666655, 1.0)
    const sun = new THREE.DirectionalLight(0xffffff, 3.0)
    scene.add(hemi, sun, sun.target)

    let sky
    const tmp = { x: 0, y: 0, z: 0 }
    const tmp2 = { x: 0, y: 0, z: 0 }
    const lookTarget = new THREE.Vector3()

    const applyTier = () => {
        const t = TIER_SETTINGS[state.tier] ?? TIER_SETTINGS.high
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, t.pixelRatio))
        renderer.shadowMap.enabled = t.shadows
        sun.castShadow = t.shadows
        if (t.shadows) {
            sun.shadow.mapSize.set(t.shadowMap, t.shadowMap)
            const r = t.shadowRange
            Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 800 })
            sun.shadow.camera.updateProjectionMatrix()
            sun.shadow.bias = -0.0005
            sun.shadow.normalBias = 0.05
            if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null }
        }
    }

    const applyEnvironment = (env) => {
        const sunDir = (() => {
            const az = THREE.MathUtils.degToRad(env?.sun?.azimuth ?? 0)
            const el = THREE.MathUtils.degToRad(env?.sun?.elevation ?? 55)
            const [x, y, z] = toGl(Math.sin(az) * Math.cos(el), Math.cos(az) * Math.cos(el), Math.sin(el))
            return new THREE.Vector3(x, y, z)
        })()
        sun.userData.dir = sunDir

        const zenith = colour(env?.sky?.zenith ?? [0.16, 0.38, 0.78])
        const horizon = colour(env?.sky?.horizon ?? [0.62, 0.77, 0.94])
        const haze = colour(env?.haze?.colour ?? [0.85, 0.91, 0.98])
        hemi.color.copy(horizon)
        hemi.groundColor.copy(haze).multiplyScalar(0.35)

        scene.fog = new THREE.FogExp2(haze, 1 / (env?.haze?.distance ?? 4000))

        // sky dome: gradient from the horizon colour to the zenith colour
        const geo = new THREE.SphereGeometry(10000, 24, 16)
        const mat = new THREE.ShaderMaterial({
            side: THREE.BackSide, depthWrite: false, fog: false,
            uniforms: { zenith: { value: zenith }, horizon: { value: horizon } },
            vertexShader: 'varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
            fragmentShader: [
                'uniform vec3 zenith;',
                'uniform vec3 horizon;',
                'varying vec3 vPos;',
                'void main() {',
                '  float h = clamp(normalize(vPos).y, 0.0, 1.0);',
                '  vec3 c = mix(horizon, zenith, pow(h, 0.6));',
                '  gl_FragColor = vec4(c, 1.0);',
                '  #include <tonemapping_fragment>',
                '  #include <colorspace_fragment>',
                '}'
            ].join('\n')
        })
        sky = new THREE.Mesh(geo, mat)
        sky.renderOrder = -1
        scene.add(sky)
    }

    const placeCamera = (dt) => {
        const line = state.line
        const p = line.at(state.s, tmp)
        const a = line.at(Math.min(state.s + LOOK_AHEAD, line.to), tmp2)
        const eyeY = p.z + state.eye
        const [cx, cy, cz] = toGl(p.x, p.y, eyeY)
        camera.position.set(cx, cy, cz)

        // look at the ride line ahead; the pitch follows the grade and is damped
        const [ax, ay, az] = toGl(a.x, a.y, a.z + state.eye)
        const k = 1 - Math.exp(-dt / 0.35)
        if (lookTarget.lengthSq() === 0)
            lookTarget.set(ax, ay, az)
        lookTarget.x += (ax - lookTarget.x) * k
        lookTarget.y += (ay - lookTarget.y) * k
        lookTarget.z += (az - lookTarget.z) * k
        camera.up.set(0, 1, 0)
        camera.lookAt(lookTarget)

        // sun and shadow follow the rider
        const dir = sun.userData.dir
        if (dir) {
            sun.position.set(cx + dir.x * 300, cy + dir.y * 300, cz + dir.z * 300)
            sun.target.position.set(cx, cy, cz)
            sun.target.updateMatrixWorld()
        }
        if (sky)
            sky.position.copy(camera.position)
    }

    const checkReady = () => {
        const { loaded, total } = state.chunks.progress(state.s)
        emit('loading', { loaded, total })
        if (!state.ready && state.chunks.isStartReady(state.s)) {
            state.ready = true
            emit('ready')
        }
    }

    const frame = (ts) => {
        if (state.disposed)
            return
        requestAnimationFrame(frame)
        if (!state.line)
            return

        const dt = Math.min((ts - (state.lastTs || ts)) / 1000, 0.25)
        state.lastTs = ts
        state.frames.push(dt * 1000)

        // speed: approach the requested speed in about SPEED_RAMP seconds
        const kv = 1 - Math.exp(-dt / (SPEED_RAMP / 3))
        state.speed += ((state.paused ? 0 : state.targetSpeed) - state.speed) * kv
        if (state.speed < 0.01)
            state.speed = 0

        state.chunks.update(state.s)

        if (state.ready) {
            const next = state.s + state.speed * dt
            // stop where loaded content ends
            const blocked = !state.chunks.isReadyAt(Math.min(next + WAIT_MARGIN, state.line.to))
            if (blocked && state.speed > 0) {
                if (!state.waiting) {
                    state.waiting = true
                    state.waitingSince = ts
                    emit('waiting', { routeDistance: state.s })
                }
            }
            else {
                state.waiting = false
                state.s = next
            }
            if (state.s >= state.line.to) {
                state.s = state.line.to
                // reported once; the view stops at the end of the world
                if (!state.endReported) {
                    state.endReported = true
                    emit('error', { code: 'out-of-coverage', message: 'end of the world reached' })
                }
                state.speed = 0
                state.targetSpeed = 0
            }
        }
        else {
            checkReady()
        }

        placeCamera(dt)
        // while the world is being built (start, or after a jump) nothing of it is drawn: no objects popping up
        root.visible = state.ready && state.chunks.isReadyAt(state.s)
        renderer.render(scene, camera)

        if (ts - state.lastPlayback > PLAYBACK_INTERVAL) {
            state.lastPlayback = ts
            emit('playback', { routeDistance: state.s, speed: state.speed, ts: Date.now() })
        }
        if (ts - state.lastStats > STATS_INTERVAL) {
            state.lastStats = ts
            emitStats()
        }
    }

    const emitStats = () => {
        const f = state.frames
        state.frames = []
        if (f.length < 10)
            return
        const sorted = [...f].sort((a, b) => a - b)
        const avg = f.reduce((a, b) => a + b, 0) / f.length
        const c = renderer.domElement
        emit('stats', {
            fpsAvg: Math.round(1000 / avg),
            frameP95Ms: Math.round(sorted[Math.floor(sorted.length * 0.95)]),
            tier: state.tier,
            memMB: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576),
            // diagnostics: what is actually drawn, and where
            canvas: `${c.clientWidth}x${c.clientHeight} buffer ${c.width}x${c.height}`,
            drawCalls: renderer.info.render.calls,
            triangles: renderer.info.render.triangles,
            chunksLoaded: state.chunks?.loaded.size,
            routeDistance: Math.round(state.s),
            camera: [camera.position.x, camera.position.y, camera.position.z].map(v => Math.round(v)).join(',')
        })
    }

    const start = async () => {
        try {
            const index = readIndex(await opts.load('world.json'))
            const tier = pickTier(index, state.tier)
            state.tier = tier
            state.index = index
            state.line = new RideLine(await opts.load(index.path.url), index.path)
            applyTier()
            applyEnvironment(index.environment)

            state.s = state.line.from
            state.chunks = new ChunkManager({
                load: opts.load, index, tier, group: root,
                onChunk: (c) => emit('chunk', c),
                onFailed: (chunk, err) => emit('error', { code: 'chunk-failed', message: `${chunk.url}: ${err?.message}` })
            })
            state.lastTs = 0
            requestAnimationFrame(frame)
        }
        catch (err) {
            emit('error', { code: err instanceof WorldError ? err.code : 'load-failed', message: err?.message ?? String(err) })
        }
    }

    const view = {
        seek(routeDistance) {
            if (!state.line)
                return
            state.s = Math.min(Math.max(routeDistance, state.line.from), state.line.to)
            state.endReported = false
            lookTarget.set(0, 0, 0)
            emit('playback', { routeDistance: state.s, speed: state.speed, ts: Date.now() })
        },
        setSpeed(metresPerSecond) { state.targetSpeed = Math.max(0, metresPerSecond) },
        setPaused(paused) { state.paused = !!paused },
        setTier(tier) {
            if (!state.index || tier === state.tier)
                return
            // only the settings; the chunks of the running tier stay (a tier switch of the content is a later step)
            state.tier = tier
            applyTier()
        },
        resize(width, height) {
            renderer.setSize(width, height, false)
            camera.aspect = width / Math.max(height, 1)
            camera.updateProjectionMatrix()
        },
        getInfo() {
            return { index: state.index, tier: state.tier, routeDistance: state.s, ready: state.ready, waiting: state.waiting }
        },
        dispose() {
            state.disposed = true
            state.chunks?.dispose()
            sky?.geometry.dispose()
            sky?.material.dispose()
            renderer.dispose()
        },
        on
    }

    canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault()
        if (state.disposed)
            return
        emit('error', { code: 'renderer-error', message: 'WebGL context lost' })
    })

    start()
    return view
}
