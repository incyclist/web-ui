import { classifyGpu } from 'incyclist-services'

/**
 * Reads the name of the graphics adapter with a throw-away context. The renderer needs it before its own context
 * exists: multisampling can only be chosen when a context is made.
 *
 * @returns {string|undefined} the adapter name, undefined if it cannot be read
 */
export const probeGpuName = () => {
    try {
        const gl = document.createElement('canvas').getContext('webgl2')
        if (!gl)
            return undefined
        const ext = gl.getExtension('WEBGL_debug_renderer_info')
        const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
        gl.getExtension('WEBGL_lose_context')?.loseContext()
        return name
    }
    catch {
        return undefined
    }
}

/**
 * Checks if the renderer should multisample (antialias) on this computer. Weak adapters (old integrated GPUs) draw
 * without it: it costs more there than the smoother edges are worth.
 *
 * @param {string} [gpuName] name of the adapter
 * @returns {boolean}
 */
export const wantsAntialias = (gpuName) => {
    const gpuClass = classifyGpu(gpuName)
    return gpuClass !== 'low' && gpuClass !== 'software'
}
