import * as THREE from 'three'
import { limitFrom, RideLine, toGl } from './rideLine'
import { ChunkStore } from './chunkStore'
import { fpsLimit, frameDue, nextPixelRatio, refreshRate, shadowDue } from './framePacing'

const EYE_HEIGHT = 1.4
const FOV = 55
const LOOK_AHEAD = 8
const SPEED_RAMP = 0.5          // s
const PLAYBACK_INTERVAL = 250   // ms
const STATS_INTERVAL = 10000    // ms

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
    high: { shadowMap: 2048, shadowRange: 90, pixelRatio: 2, shadows: true },
    mid: { shadowMap: 1024, shadowRange: 90, pixelRatio: 1.5, shadows: true },
    // low: starts below full resolution and may go further down than the other tiers (old integrated GPUs)
    low: { shadowMap: 0, shadowRange: 0, pixelRatio: 0.8, minRatio: 0.5, shadows: false }
}

// camera-like tone mapping: AgX, a little contrast and colour (replaces ACES)
let toneMappingPatched = false
const patchToneMapping = () => {
    if (toneMappingPatched)
        return
    toneMappingPatched = true
    const from = 'vec3 CustomToneMapping( vec3 color ) { return color; }'
    if (!THREE.ShaderChunk.tonemapping_pars_fragment.includes(from)) {
        console.warn('world: tone mapping chunk changed, AgX look is not applied')
        return
    }
    THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(from,
        'vec3 CustomToneMapping( vec3 color ) { vec3 c = pow(AgXToneMapping(color), vec3(1.22)) * 1.16; ' +
        'return clamp(mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 1.22), 0.0, 1.0); }')
}

// a photographed sky (Poly Haven kloofendal_48d_partly_cloudy_puresky, CC0): half a panorama, the sun in its middle.
// It is seen, mirrored, and lights the scene. Loaded once.
// static picture in public/images, referenced like the other images
const SKY_URL = 'images/world-sky.jpg'
let skyTexture
const loadSky = () => {
    skyTexture = skyTexture ?? new THREE.TextureLoader().loadAsync(SKY_URL).then(t => {
        Object.assign(t, { colorSpace: THREE.SRGBColorSpace, wrapS: THREE.RepeatWrapping, anisotropy: 8, minFilter: THREE.LinearFilter, generateMipmaps: false })
        return t
    })
    return skyTexture
}

const SKY_VERTEX = 'varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'
const skyFragment = (mirror) => `uniform sampler2D map; uniform vec3 h; uniform float turn; varying vec3 p;
    void main() { vec3 d = normalize(p); float e = asin(clamp(d.y, -1.0, 1.0)), deg = degrees(e);
    vec2 uv = vec2(atan(d.x, -d.z) / 6.2831853 + 0.5 - turn, clamp(e / 1.5707963, 0.004, 0.999));
    vec3 c = textureGrad(map, uv, vec2(0.0), vec2(0.0)).rgb * 2.0; c = mix(c, h, ${mirror ? '0.0' : '0.92 * exp(-max(deg, 0.0) / 2.2)'});
    ${mirror ? 'c = mix(vec3(0.24, 0.235, 0.205), c, smoothstep(-1.0, 1.5, deg));' : ''}
    gl_FragColor = vec4(c, 1.0);
    ${mirror ? '' : '#include <tonemapping_fragment>\n#include <colorspace_fragment>'} }`

const ANISOTROPY = { high: 8, mid: 4, low: 1 }
const HITCH_MS = 50              // a frame that takes longer is a visible hitch
const STALL_MS = 100             // a frame that takes longer is a stall

const colour = (rgb) => new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2], THREE.LinearSRGBColorSpace)

/**
 * Creates the 3D view of an ORW world on a canvas. The view only executes commands (see the world contract in
 * incyclist-services): it does not read the package index, does not decide what to load and does not log.
 * @param {HTMLCanvasElement} canvas
 * @param {{ load: (path:string, build?:number)=>Promise<ArrayBuffer>, fov?: number, limitFps?: boolean }} opts `limitFps`: limits the
 *   frame rate depending on the speed, to save power
 */
export const createWorldRenderer = (canvas, opts) => {
    const handlers = {}
    const emit = (name, payload) => (handlers[name] ?? []).forEach(cb => { try { cb(payload) } catch (e) { console.error(e) } })
    const on = (name, cb) => { (handlers[name] = handlers[name] ?? []).push(cb) }

    const state = {
        tier: 'high',
        eye: EYE_HEIGHT,
        s: 0,                 // playhead (route distance)
        targetSpeed: 0,
        speed: 0,
        paused: false,
        waiting: false,
        waitingSince: 0,
        visible: false,       // scenery is shown only when services says so
        limit: 0,             // end of the loaded content
        initialized: false,
        lastChunkTs: 0,
        firstFrameTs: 0,
        disposed: false,
        line: undefined,
        chunks: undefined,
        lastTs: 0,
        lastPlayback: 0,
        lastStats: 0,
        frames: [],
        pitch: 0,
        shadedAt: undefined,  // rider position of the last shadow map (undefined: draw one now)
        shadowFrames: 0,      // frames drawn since
        pace: { since: 0, frames: 0, slowSeconds: 0, quickSeconds: 0 },
        minRatio: undefined,  // lowest pixel ratio of the tier (undefined: the default)
        stepDowns: 0,         // times the pixel ratio was lowered because the frame rate was too low
        fpsLimit: undefined,  // frames per second (undefined: every refresh of the screen)
        refreshes: [],        // latest times between two refreshes (ms)
        lastRefresh: 0
    }

    patchFog()
    patchToneMapping()
    // alpha: false - a transparent context turns the edges of the leaves white
    // antialias can only be chosen when the context is made: the caller turns it off for weak GPUs (multisampling is
    // expensive on integrated graphics)
    const antialias = opts.antialias ?? true
    const renderer = new THREE.WebGLRenderer({ canvas, antialias, alpha: false, powerPreference: 'high-performance' })
    if (!renderer.capabilities.isWebGL2) {
        // WebGLRenderer in three >= 163 is always WebGL2; kept for readability
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.CustomToneMapping
    renderer.toneMappingExposure = 1.35

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(opts.fov ?? FOV, 16 / 9, 0.1, 12000)
    const root = new THREE.Group()
    scene.add(root)

    const hemi = new THREE.HemisphereLight(0xffffff, 0x666655, 1.0)
    const sun = new THREE.DirectionalLight(new THREE.Color(1, 0.94, 0.83), 3.0)
    scene.add(hemi, sun, sun.target)

    let sky
    const tmp = { x: 0, y: 0, z: 0 }
    const tmp2 = { x: 0, y: 0, z: 0 }
    const lookTarget = new THREE.Vector3()

    const applyTier = () => {
        const t = TIER_SETTINGS[state.tier] ?? TIER_SETTINGS.high
        state.maxRatio = Math.min(window.devicePixelRatio || 1, t.pixelRatio)
        state.minRatio = t.minRatio
        state.ratio = state.maxRatio
        renderer.setPixelRatio(state.ratio)
        renderer.shadowMap.enabled = t.shadows
        // drawn on demand (see placeCamera), not on every frame: it costs a second pass over the scene
        renderer.shadowMap.autoUpdate = false
        state.shadedAt = undefined
        sun.castShadow = t.shadows
        if (t.shadows) {
            sun.shadow.mapSize.set(t.shadowMap, t.shadowMap)
            const r = t.shadowRange
            Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 1500 })
            sun.shadow.camera.updateProjectionMatrix()
            sun.shadow.bias = -0.0005
            sun.shadow.normalBias = 0.05
            if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null }
        }
    }

    // replaces the drawn sky as soon as the picture is there (it stays if the picture cannot be loaded)
    const applyPhotoSky = async (mesh, haze, azimuth) => {
        try {
            const map = await loadSky()
            if (state.disposed || sky !== mesh)
                return
            const uniforms = { map: { value: map }, h: { value: new THREE.Vector3(haze.r, haze.g, haze.b) }, turn: { value: azimuth / (2 * Math.PI) } }
            mesh.material.dispose()
            mesh.material = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms, vertexShader: SKY_VERTEX, fragmentShader: skyFragment(false) })

            // light of the sky: the picture as environment map, ground below the horizon; no hemisphere light then
            const s = new THREE.Scene()
            const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32),
                new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms, vertexShader: SKY_VERTEX, fragmentShader: skyFragment(true) }))
            s.add(dome)
            const pmrem = new THREE.PMREMGenerator(renderer)
            scene.environment?.dispose()
            scene.environment = pmrem.fromScene(s, 0, 0.1, 50).texture
            pmrem.dispose()
            dome.geometry.dispose()
            dome.material.dispose()
            hemi.intensity = 0
        }
        catch (err) {
            console.warn('world: photographed sky not available, drawn sky is used', err)
        }
    }

    const applyEnvironment = (env) => {
        hemi.intensity = 1.0
        scene.environment?.dispose()
        scene.environment = null
        // intensity as in the reference viewer: 1.35 * pi / sin(elevation)
        const elevation = THREE.MathUtils.degToRad(env?.sun?.elevation ?? 55)
        sun.intensity = 1.35 * Math.PI / Math.max(Math.sin(elevation), 0.2)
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

        applyPhotoSky(sky, haze, THREE.MathUtils.degToRad(env?.sun?.azimuth ?? 0))
    }

    const placeCamera = (dt) => {
        const line = state.line
        const p = line.at(state.s, tmp)
        const a = line.at(line.position(state.s + LOOK_AHEAD), tmp2)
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

        // sun and shadow follow the rider, in steps: the shadow map is drawn again only when the sun moves, so the
        // map that was drawn last still fits in between
        const dir = sun.userData.dir
        state.shadowFrames++
        if (dir && shadowDue({ s: state.s, shadedAt: state.shadedAt, framesSince: state.shadowFrames })) {
            state.shadedAt = state.s
            state.shadowFrames = 0
            renderer.shadowMap.needsUpdate = true
            sun.position.set(cx + dir.x * 300, cy + dir.y * 300, cz + dir.z * 300)
            sun.target.position.set(cx, cy, cz)
            sun.target.updateMatrixWorld()
        }
        if (sky)
            sky.position.copy(camera.position)
    }

    // stutter: frames that took long while the scenery was shown and the ride was running
    const stutter = { hitches: 0, stalls: 0, worstMs: 0, withChunk: 0 }
    const stutterTotal = { hitches: 0, stalls: 0, worstMs: 0, withChunk: 0, frames: 0 }
    const countStutter = (ts, ms) => {
        stutterTotal.frames++
        if (ms <= HITCH_MS)
            return
        const chunk = ts - state.lastChunkTs < 150
        for (const st of [stutter, stutterTotal]) {
            st.hitches++
            if (ms > STALL_MS) st.stalls++
            if (chunk) st.withChunk++
            st.worstMs = Math.max(st.worstMs, Math.round(ms))
        }
    }

    // live numbers for the stats display (only used when the rider switched it on)
    const hud = { since: 0, frames: 0 }
    const emitHud = (ts) => {
        hud.frames++
        if (!hud.since)
            hud.since = ts
        if (ts - hud.since < 1000)
            return
        const fps = Math.round(hud.frames * 1000 / (ts - hud.since))
        hud.since = ts
        hud.frames = 0
        const c = renderer.domElement
        emit('hud', {
            fps, fpsLimit: state.fpsLimit && Math.round(state.fpsLimit), tier: state.tier, pixelRatio: Math.round(state.ratio * 100) / 100,
            canvas: `${c.width}x${c.height}`, drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
            chunks: state.chunks?.size ?? 0, hitches: stutterTotal.hitches, stalls: stutterTotal.stalls, worstMs: stutterTotal.worstMs,
            hitchesWithChunk: stutterTotal.withChunk, routeDistance: Math.round(state.s)
        })
    }

    // a device that cannot keep up gets a coarser picture instead of a jerky one (checked once a second, only
    // while the ride is running: loading and pauses say nothing about the frame rate)
    const adaptResolution = (ts) => {
        const p = state.pace
        if (!state.visible || state.paused || state.waiting) {
            p.since = 0
            return
        }
        p.frames++
        if (!p.since)
            p.since = ts
        if (ts - p.since < 1000)
            return
        const fps = p.frames * 1000 / (ts - p.since)
        p.since = ts
        p.frames = 0
        const next = nextPixelRatio({ ratio: state.ratio, maxRatio: state.maxRatio, floor: state.minRatio, fps, limit: state.fpsLimit, slowSeconds: p.slowSeconds, quickSeconds: p.quickSeconds })
        p.slowSeconds = next.slowSeconds
        p.quickSeconds = next.quickSeconds
        if (next.ratio !== state.ratio) {
            if (next.ratio < state.ratio)
                state.stepDowns++
            state.ratio = next.ratio
            renderer.setPixelRatio(state.ratio)
        }
    }

    // the start is the same place as the end: everything that is measured along the line moves on by one lap, nothing else changes
    const nextLap = () => {
        const { lap } = state.line
        state.s -= lap
        state.limit -= lap
        if (state.shadedAt !== undefined)
            state.shadedAt -= lap
    }

    const resume = (ts) => {
        state.waiting = false
        emit('resumed', { routeDistance: state.s, waitingMs: Math.round(ts - state.waitingSince) })
    }

    // loading is not limited: the scenery is built up frame by frame
    const skipFrame = (ts) => {
        if (!opts.limitFps)
            return false
        if (state.lastRefresh)
            state.refreshes = [...state.refreshes.slice(-59), ts - state.lastRefresh]
        state.lastRefresh = ts
        if (!state.visible) {
            state.fpsLimit = undefined
            return false
        }
        const refresh = refreshRate(state.refreshes)
        state.fpsLimit = fpsLimit({ speed: state.speed, refresh, current: state.fpsLimit })
        return !frameDue({ elapsed: ts - state.lastTs, limit: state.fpsLimit, refresh })
    }

    const frame = (ts) => {
        if (state.disposed)
            return
        requestAnimationFrame(frame)
        if (!state.line || skipFrame(ts))
            return

        const dt = Math.min((ts - (state.lastTs || ts)) / 1000, 0.25)
        state.lastTs = ts
        state.frames.push(dt * 1000)
        if (state.visible && state.firstFrame && !state.paused && !state.waiting)
            countStutter(ts, dt * 1000)
        emitHud(ts)
        adaptResolution(ts)

        // speed: approach the requested speed in about SPEED_RAMP seconds
        const kv = 1 - Math.exp(-dt / (SPEED_RAMP / 3))
        state.speed += ((state.paused ? 0 : state.targetSpeed) - state.speed) * kv
        if (state.speed < 0.01)
            state.speed = 0

        state.chunks?.showAt(state.s)
        if (state.visible) {
            const next = state.s + state.speed * dt
            // stop where the loaded content ends
            const blocked = next > state.limit
            if (blocked && state.speed > 0) {
                if (!state.waiting) {
                    state.waiting = true
                    state.waitingSince = ts
                    emit('waiting', { routeDistance: state.s })
                }
            }
            else {
                if (state.waiting && !blocked)
                    resume(ts)
                state.s = next
            }
            if (state.line.lap && state.s >= state.line.to)
                nextLap()
            else if (state.s >= state.line.to) {
                state.s = state.line.to
                // the view stops at the end of the world
                state.speed = 0
                state.targetSpeed = 0
            }
        }

        placeCamera(dt)
        // while the world is being built (start, or after a jump) nothing of it is drawn: no objects popping up
        // A new chunk is drawn once while the scenery is still hidden (the canvas is not shown yet): geometry and
        // textures are uploaded to the GPU now, so that the first visible frame does not stall.
        const warmUp = !state.visible && state.warmUp
        state.warmUp = false
        root.visible = warmUp || (state.visible && !state.waiting)
        const tRender = state.visible && root.visible && !state.firstFrame ? performance.now() : 0
        renderer.render(scene, camera)
        if (tRender) {
            state.firstFrame = true
            state.firstFrameTs = performance.now()
            emit('firstFrame', { ms: performance.now() - tRender })
        }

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
        const st = { ...stutter }
        Object.assign(stutter, { hitches: 0, stalls: 0, worstMs: 0, withChunk: 0 })
        emit('stats', {
            fpsAvg: Math.round(1000 / avg),
            frameP95Ms: Math.round(sorted[Math.floor(sorted.length * 0.95)]),
            memMB: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576),
            // diagnostics: what is actually drawn, and where
            canvas: `${c.clientWidth}x${c.clientHeight} buffer ${c.width}x${c.height}`,
            drawCalls: renderer.info.render.calls,
            triangles: renderer.info.render.triangles,
            pixelRatio: Math.round(state.ratio * 100) / 100,
            fpsLimit: state.fpsLimit && Math.round(state.fpsLimit),
            // frames drawn in this window (hitches / frames: the share of frames that were visibly late), steps down so far
            frames: f.length, stepDowns: state.stepDowns, antialias,
            hitches: st.hitches, stalls: st.stalls, worstFrameMs: st.worstMs, hitchesWithChunk: st.withChunk,
            chunksLoaded: state.chunks?.size,
            routeDistance: Math.round(state.s),
            camera: [camera.position.x, camera.position.y, camera.position.z].map(v => Math.round(v)).join(',')
        })
    }

    // the adapter name tells a real GPU from software rendering (which is slow whatever the tier)
    const gpuName = () => {
        try {
            const gl = renderer.getContext()
            const ext = gl.getExtension('WEBGL_debug_renderer_info')
            return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
        }
        catch {
            return undefined
        }
    }

    const init = (cmd) => {
        try {
            state.tier = cmd.tier
            state.eye = cmd.eyeHeight ?? EYE_HEIGHT
            reset()
            state.line = new RideLine(cmd.rideLine, cmd.loop)
            applyTier()
            applyEnvironment(cmd.environment)
            state.s = cmd.routeDistance ?? state.line.from
            state.limit = state.s
            state.chunks = new ChunkStore({
                load: (path) => opts.load(path, cmd.build), group: root,
                anisotropy: Math.min(ANISOTROPY[state.tier] ?? 1, renderer.capabilities.getMaxAnisotropy()),
                onFetched: (c) => emit('fetched', c),
                onLoaded: (c) => { state.lastChunkTs = performance.now(); state.warmUp = true; emit('loaded', c) },
                onFailed: (c) => emit('failed', c),
                onFreed: (c) => emit('freed', c)
            })
            state.initialized = true
            state.lastTs = 0
            emit('initialized', { gpu: gpuName() })
            if (!state.running) {
                state.running = true
                requestAnimationFrame(frame)
            }
        }
        catch (err) {
            emit('error', { code: 'renderer-error', message: err?.message ?? String(err) })
        }
    }

    // (re)initialisation: everything of an earlier init goes
    const reset = () => {
        state.chunks?.dispose()
        state.chunks = undefined
        state.line = undefined
        state.visible = false
        state.firstFrame = false
        state.waiting = false
        state.speed = 0
        state.targetSpeed = 0
        root.visible = false
        if (sky) {
            scene.remove(sky)
            sky.geometry.dispose()
            sky.material.dispose()
            sky = undefined
        }
        lookTarget.set(0, 0, 0)
    }

    const view = {
        /** executes one command of the world contract */
        command(cmd) {
            if (state.disposed)
                return
            switch (cmd.type) {
                case 'init': return init(cmd)
                case 'load': return state.chunks?.add(cmd)
                case 'free': return state.chunks?.free(cmd.id)
                case 'limit': state.limit = limitFrom(cmd.routeDistance, state.s, state.line?.lap); return
                case 'seek': return view.seek(cmd.routeDistance)
                case 'speed': state.targetSpeed = Math.max(0, cmd.speed); return
                case 'pause': state.paused = !!cmd.paused; return
                case 'visible': state.visible = !!cmd.visible; return
            }
        },
        seek(routeDistance) {
            if (!state.line)
                return
            state.s = state.line.position(routeDistance)
            lookTarget.set(0, 0, 0)
            emit('playback', { routeDistance: state.s, speed: state.speed, ts: Date.now() })
        },
        /** name of the graphics adapter (a real GPU or software rendering) */
        gpu: () => gpuName(),
        resize(width, height) {
            renderer.setSize(width, height, false)
            camera.aspect = width / Math.max(height, 1)
            camera.updateProjectionMatrix()
        },
        dispose() {
            state.disposed = true
            state.chunks?.dispose()
            sky?.geometry.dispose()
            sky?.material.dispose()
            scene.environment?.dispose()
            renderer.dispose()
        },
        on
    }

    canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault()
        if (state.disposed)
            return
        emit('error', { code: 'context-lost', message: 'WebGL context lost' })
    })

    return view
}
